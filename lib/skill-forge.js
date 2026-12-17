/**
 * 反思 → 技能闭环（2026-12-17）。
 *
 * 以前 forge.js 只留了「手动加技能」的口子，反思记下的教训、攒着的改进建议
 * 永远停在知识库里，没人整理成能照着做的步骤。
 *
 * 这一层做四件事：
 *   1. 收集信号：反思攒的改进建议、自评教训、高命中知识
 *   2. 让模型整理成候选技能（名字/何时用/步骤/置信度/证据）
 *   3. 按阈值分流：高置信自动入库，中等进待确认队列，低置信丢掉
 *   4. 长期没命中的技能标成休眠（不再注入/匹配），用到了再醒
 *
 * 模型调用走 ctx.llm.stream，和复盘同一套路；任何异常都吞掉 —— 整理是加分项，
 * 不能因为它挂掉影响聊天。
 */
import { getValue, setValue } from './db.js'
import { readStore } from './store.js'
import { normalizeForDedupe, similarity } from './learning.js'
import { readProposals, LESSON_TAG, LESSON_SOURCE_REF, todayOf, quotaLeft, bumpState } from './reflect.js'
import { addSkill, readSkills, writeSkills, skillUsageStats } from './forge.js'
import { pickModel } from './emotion.js'

export const FORGE_CONFIG_KEY = 'skillForge'
export const FORGE_STATE_KEY = 'skillForgeState'
export const FORGE_PENDING_KEY = 'skillForgePending'

export const DEFAULT_SKILL_FORGE = {
  enabled: true,
  // 每天最多整理几次（每次一次模型调用）
  perDay: 2,
  // 至少攒够几条信号才值得跑
  minSignals: 2,
  // 置信度 ≥ autoAccept 自动入库
  autoAccept: 0.75,
  // 置信度 ≥ minConfidence 进待确认队列；低于它丢掉
  minConfidence: 0.4,
  // 多少天没命中且从没用过就休眠
  staleDays: 30,
  // 和已有技能名的相似度阈值（超过算重复）
  dupThreshold: 0.65,
  // 最多给模型看多少条信号
  maxSignals: 16,
  // 两次自动整理的最小间隔
  minIntervalMs: 10 * 60 * 1000,
}

const MAX_NAME = 40
const MAX_WHEN = 120
const MAX_STEP = 200
const MAX_STEPS = 8
const MAX_EVIDENCE = 6
const MAX_PENDING = 20
const MAX_CANDIDATES = 3

function cleanText(value, max) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

function clamp01(value, fallback = 0) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(1, Math.max(0, n))
}

function shortId(text) {
  let h = 0
  const s = String(text ?? '')
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h.toString(36)
}

function newCandidateId() {
  return `fc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}

/** 读配置；和 learning/reflect 一样，配置放独立 kv 键。 */
export function readSkillForgeConfig() {
  try {
    const stored = getValue(FORGE_CONFIG_KEY)
    if (stored && typeof stored === 'object') return stored
  } catch {
    // 没装 db 或库坏了都当没配置
  }
  return null
}

export function writeSkillForgeConfig(patch = {}) {
  const cur = readSkillForgeConfig() ?? {}
  const next = { ...cur }
  for (const key of Object.keys(DEFAULT_SKILL_FORGE)) {
    if (patch?.[key] !== undefined) next[key] = patch[key]
  }
  setValue(FORGE_CONFIG_KEY, next)
  return next
}

/** 取生效配置：库里有就用库里的，逐项回落默认值。 */
export function skillForgeConfig(modules, override) {
  const stored = readSkillForgeConfig()
  const merged = { ...DEFAULT_SKILL_FORGE }
  for (const src of [modules?.skillForge, stored, override]) {
    if (!src || typeof src !== 'object') continue
    for (const key of Object.keys(DEFAULT_SKILL_FORGE)) {
      if (src[key] !== undefined && src[key] !== null) merged[key] = src[key]
    }
  }
  merged.enabled = merged.enabled === true
  merged.perDay = Math.max(0, Math.floor(Number(merged.perDay) || 0))
  merged.minSignals = Math.max(1, Math.floor(Number(merged.minSignals) || 1))
  merged.autoAccept = clamp01(merged.autoAccept, DEFAULT_SKILL_FORGE.autoAccept)
  merged.minConfidence = clamp01(merged.minConfidence, DEFAULT_SKILL_FORGE.minConfidence)
  merged.staleDays = Math.max(1, Math.floor(Number(merged.staleDays) || DEFAULT_SKILL_FORGE.staleDays))
  merged.dupThreshold = clamp01(merged.dupThreshold, DEFAULT_SKILL_FORGE.dupThreshold)
  merged.maxSignals = Math.max(1, Math.floor(Number(merged.maxSignals) || DEFAULT_SKILL_FORGE.maxSignals))
  merged.minIntervalMs = Math.max(0, Number(merged.minIntervalMs) || 0)
  return merged
}

export function readForgeState() {
  try {
    const state = getValue(FORGE_STATE_KEY)
    return state && typeof state === 'object' ? state : null
  } catch {
    return null
  }
}

export function writeForgeState(state) {
  setValue(FORGE_STATE_KEY, state)
  return state
}

export function readPendingCandidates() {
  try {
    const list = getValue(FORGE_PENDING_KEY)
    return Array.isArray(list) ? list.filter((x) => x && typeof x.name === 'string') : []
  } catch {
    return []
  }
}

export function writePendingCandidates(list) {
  const clean = Array.isArray(list) ? list.slice(0, MAX_PENDING) : []
  setValue(FORGE_PENDING_KEY, clean)
  return clean
}

/**
 * 收集信号。纯函数，不读盘不写盘之外的东西（readProposals/readStore 只读）。
 *
 * 来源：改进建议（proposals）、教训条目（self-review / sourceRef=复盘）、
 * 高命中知识（hits 高的跳过教训，避免重复）。
 */
export function collectForgeSignals(store, proposals, options = {}) {
  const max = Math.max(1, Math.floor(Number(options.maxSignals) || DEFAULT_SKILL_FORGE.maxSignals))
  const entries = Array.isArray(store?.entries) ? store.entries : []
  const knowledge = entries.filter((e) => e && e.module === 'knowledge' && typeof e.text === 'string' && e.text.trim())
  const isLesson = (e) => (Array.isArray(e.tags) && e.tags.includes(LESSON_TAG)) || e.sourceRef === LESSON_SOURCE_REF

  const lessons = knowledge
    .filter(isLesson)
    .slice()
    .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))
    .slice(0, Math.max(2, Math.ceil(max / 3)))

  const lessonIds = new Set(lessons.map((e) => e.id))
  const hits = knowledge
    .filter((e) => !lessonIds.has(e.id) && (Number(e.hits) || 0) > 0)
    .slice()
    .sort((a, b) => (Number(b.hits) || 0) - (Number(a.hits) || 0))
    .slice(0, Math.max(2, Math.ceil(max / 3)))

  const props = (Array.isArray(proposals) ? proposals : []).filter((p) => p && typeof p.text === 'string' && p.text.trim())

  const signals = []
  for (const p of props.slice(0, Math.max(3, Math.ceil(max / 2)))) {
    signals.push({ id: `p:${shortId(p.text)}`, kind: 'proposal', text: cleanText(p.text, 200), count: Number(p.count) || 1 })
  }
  for (const e of lessons) {
    signals.push({ id: `e:${e.id}`, kind: 'lesson', text: cleanText(e.text, 200) })
  }
  for (const e of hits) {
    signals.push({ id: `e:${e.id}`, kind: 'knowledge', text: cleanText(e.text, 200), hits: Number(e.hits) || 0 })
  }
  const trimmed = signals.slice(0, max)
  const signature = trimmed.map((s) => s.id).sort().join('|')
  return { signals: trimmed, signature, counts: { proposals: props.length, lessons: lessons.length, knowledge: hits.length } }
}

/** 纯函数收集：直接从库读。 */
export function readForgeSignals(options = {}) {
  try {
    return collectForgeSignals(readStore(), readProposals(), options)
  } catch {
    return { signals: [], signature: '', counts: { proposals: 0, lessons: 0, knowledge: 0 } }
  }
}

export function buildSkillForgeSystem() {
  return [
    '你是记忆系统的技能整理员。',
    '请从给定的「改进建议、教训、高命中知识」里，提炼出真正可复用的「技能」——带明确步骤、下次遇到同类情况能照着做的东西。',
    '只输出一个 JSON 对象，不要解释，不要 markdown 代码块：',
    '{"skills":[{"name":"技能名","when":"什么时候用","steps":["步骤1","步骤2"],"confidence":0.0,"evidence":["信号id"]}]}',
    '要求：',
    '- 最多 3 条；没有真正可复用的就输出 {"skills":[]}。',
    '- name ≤ 40 字、when ≤ 120 字、每一步 ≤ 200 字、步骤 2~8 步；步骤必须是动作，不是感想。',
    '- confidence 是 0~1 的数：证据多、步骤明确、可复用的给高分（≥0.75）；只有一两条弱信号、拿不准的给 0.4~0.7。',
    '- evidence 填支撑这条技能的信号 id（列表里的编号），不要编。',
    '- 和已有技能重复的不要重复输出。',
  ].join('\n')
}

export function buildSkillForgeUser({ signals = [], skills = [] } = {}) {
  const lines = []
  if (skills.length > 0) {
    lines.push('【已有技能（避免重复）】')
    for (const s of skills.slice(0, 12)) lines.push(`- ${s.name}：${s.when || '（无）'}`)
    lines.push('')
  }
  lines.push('【信号】')
  for (const s of signals) {
    const tag = s.kind === 'proposal' ? '改进建议' : s.kind === 'lesson' ? '教训' : '高命中知识'
    lines.push(`- [${s.id}] (${tag}${s.count && s.count > 1 ? `，出现${s.count}次` : ''}${s.hits ? `，命中${s.hits}次` : ''}) ${s.text}`)
  }
  return lines.join('\n')
}

/** 解析模型输出里的技能候选；校验并收敛到安全范围。 */
export function parseSkillCandidates(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return []
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return []
  let obj
  try {
    obj = JSON.parse(text.slice(start, end + 1))
  } catch {
    return []
  }
  const list = Array.isArray(obj?.skills) ? obj.skills : []
  const out = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const name = cleanText(item.name, MAX_NAME)
    if (!name) continue
    const stepList = (Array.isArray(item.steps) ? item.steps : [item.steps])
      .map((s) => cleanText(s, MAX_STEP))
      .filter(Boolean)
      .slice(0, MAX_STEPS)
    if (stepList.length === 0) continue
    const evidence = (Array.isArray(item.evidence) ? item.evidence : [])
      .map((e) => cleanText(e, 40))
      .filter(Boolean)
      .slice(0, MAX_EVIDENCE)
    out.push({
      name,
      when: cleanText(item.when, MAX_WHEN),
      steps: stepList,
      confidence: clamp01(item.confidence, 0.5),
      evidence,
    })
  }
  return out.slice(0, MAX_CANDIDATES)
}

function isDuplicateName(name, existingNames, threshold) {
  const norm = normalizeForDedupe(name)
  for (const old of existingNames) {
    if (!old) continue
    if (normalizeForDedupe(old) === norm) return true
    if (similarity(name, old) >= threshold) return true
  }
  return false
}

/**
 * 应用候选：高置信入库、中等进待确认、低置信丢弃。
 * 写盘：addSkill（skills.json）、待确认队列（kv）。
 */
export function applySkillCandidates(candidates, options = {}) {
  const autoAccept = clamp01(options.autoAccept, DEFAULT_SKILL_FORGE.autoAccept)
  const minConfidence = clamp01(options.minConfidence, DEFAULT_SKILL_FORGE.minConfidence)
  const dupThreshold = clamp01(options.dupThreshold, DEFAULT_SKILL_FORGE.dupThreshold)
  const result = { accepted: [], queued: [], dropped: [] }
  const existingNames = readSkills().skills.map((s) => s.name)
  const pending = readPendingCandidates()
  const pendingNames = pending.map((p) => p.name)

  for (const cand of Array.isArray(candidates) ? candidates : []) {
    if (!cand || !cand.name) continue
    if (isDuplicateName(cand.name, existingNames, dupThreshold) || isDuplicateName(cand.name, pendingNames, dupThreshold)) {
      result.dropped.push({ name: cand.name, reason: 'duplicate' })
      continue
    }
    if (cand.confidence >= autoAccept) {
      const skill = addSkill({
        name: cand.name,
        when: cand.when,
        steps: cand.steps,
        source: '反思提炼',
        confidence: cand.confidence,
        evidence: cand.evidence,
      })
      existingNames.push(skill.name)
      result.accepted.push(skill)
      continue
    }
    if (cand.confidence >= minConfidence) {
      const entry = {
        id: newCandidateId(),
        name: cand.name,
        when: cand.when,
        steps: cand.steps,
        confidence: cand.confidence,
        evidence: cand.evidence,
        at: Date.now(),
      }
      pending.push(entry)
      pendingNames.push(entry.name)
      result.queued.push(entry)
      continue
    }
    result.dropped.push({ name: cand.name, reason: 'low-confidence', confidence: cand.confidence })
  }
  if (result.queued.length > 0) writePendingCandidates(pending)
  return result
}

export function acceptPendingCandidate(id) {
  const key = String(id ?? '').trim()
  const pending = readPendingCandidates()
  const index = pending.findIndex((p) => p.id === key)
  if (index < 0) return null
  const [entry] = pending.splice(index, 1)
  const skill = addSkill({
    name: entry.name,
    when: entry.when,
    steps: entry.steps,
    source: '确认入库',
    confidence: entry.confidence,
    evidence: entry.evidence,
  })
  writePendingCandidates(pending)
  return skill
}

export function rejectPendingCandidate(id) {
  const key = String(id ?? '').trim()
  const pending = readPendingCandidates()
  const next = pending.filter((p) => p.id !== key)
  if (next.length === pending.length) return false
  writePendingCandidates(next)
  return true
}

/**
 * 休眠：两类技能会被标成 dormant（不再参与匹配和注入；一旦命中 bumpSkillHits 自动醒）：
 *   - 从没用过、超过 staleDays 天没动静的；
 *   - 用过、但超过 staleDays×3 天没再命中的（2026-12-17 增强：老技能不能光靠「用过一次」赖着不走；
 *     阈值留 3 倍，保证「刚用过的技能」在常规观察窗口内不会被误伤）。
 */
export const USED_IDLE_FACTOR = 3

export function sweepStaleSkills(options = {}) {
  const now = Number(options.now) || Date.now()
  const staleDays = Math.max(1, Math.floor(Number(options.staleDays) || DEFAULT_SKILL_FORGE.staleDays))
  const neverCutoff = now - staleDays * 24 * 60 * 60 * 1000
  const usedCutoff = now - staleDays * USED_IDLE_FACTOR * 24 * 60 * 60 * 1000
  const store = readSkills()
  let count = 0
  for (const skill of store.skills) {
    if (skill.dormant) continue
    const hits = Number(skill.hits) || 0
    const last = Number(skill.lastUsedAt) || Number(skill.createdAt) || 0
    if (last <= 0) continue
    if (hits > 0) {
      if (last < usedCutoff) {
        skill.dormant = true
        count += 1
      }
      continue
    }
    if (last < neverCutoff) {
      skill.dormant = true
      count += 1
    }
  }
  if (count > 0) writeSkills(store)
  return count
}

/** 真去问一次模型：把信号整理成技能候选。 */
export async function extractSkillCandidates(ctx, model, { signals = [], skills = [], sessionId } = {}) {
  if (!model?.provider || !model?.model) return null
  if (typeof ctx?.llm?.stream !== 'function') return null
  if (!Array.isArray(signals) || signals.length === 0) return null

  let out = ''
  try {
    for await (const chunk of ctx.llm.stream({
      provider: model.provider,
      model: model.model,
      system: buildSkillForgeSystem(),
      messages: [
        {
          role: 'user',
          id: `forge_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
          content: [{ type: 'text', text: buildSkillForgeUser({ signals, skills }) }],
          source: { kind: 'plugin', plugin: 'dsh-shared-brain' },
        },
      ],
      ...(sessionId ? { sessionId } : {}),
      temperature: 0.1,
      maxTokens: 600,
    })) {
      if (!chunk) continue
      if (chunk.type === 'text-delta') out += chunk.text
      if (chunk.type === 'finish' && chunk.reason?.kind === 'error') return null
    }
  } catch {
    return null
  }
  return parseSkillCandidates(out)
}

/**
 * 跑一次技能整理。force=true 跳过「信号没变」检查，但仍走额度与间隔。
 */
export async function runSkillForge(ctx, model, logger, options = {}) {
  const now = Date.now()
  const config = skillForgeConfig(null, options.config)
  if (!config.enabled && !options.force) return { ok: false, reason: 'disabled' }
  const state = readForgeState()
  if (!options.force && quotaLeft(config, state, now) <= 0) return { ok: false, reason: 'quota' }
  if (!options.force && state && state.at && now - Number(state.at) < config.minIntervalMs) {
    return { ok: false, reason: 'interval' }
  }
  const { signals, signature, counts } = readForgeSignals({ maxSignals: config.maxSignals })
  if (signals.length < config.minSignals) return { ok: false, reason: 'few-signals', counts }
  if (!options.force && state && state.sig === signature && state.count > 0) return { ok: false, reason: 'same-signals' }

  const skills = readSkills().skills
  const candidates = await extractSkillCandidates(ctx, model, { signals, skills, sessionId: options.sessionId })
  if (candidates == null) return { ok: false, reason: 'model' }
  const applied = applySkillCandidates(candidates, config)
  const swept = sweepStaleSkills({ staleDays: config.staleDays })
  const nextState = { ...bumpState(state, 1, now), at: now, sig: signature }
  writeForgeState(nextState)
  const summary = {
    ok: true,
    at: now,
    candidates: candidates.length,
    accepted: applied.accepted.map((s) => ({ id: s.id, name: s.name })),
    queued: applied.queued.map((c) => ({ id: c.id, name: c.name, confidence: c.confidence })),
    dropped: applied.dropped,
    swept,
    counts,
  }
  try {
    logger?.info?.(`技能整理：候选 ${summary.candidates}，入库 ${summary.accepted.length}，待确认 ${summary.queued.length}`)
  } catch {
    // 日志炸了也不算事
  }
  return summary
}

/** 每轮收尾时异步调一次：攒够信号并且有新东西才跑。 */
export async function maybeForgeSkills(ctx, agent, logger) {
  try {
    const config = skillForgeConfig(null)
    if (!config.enabled) return null
    const state = readForgeState()
    const now = Date.now()
    if (quotaLeft(config, state, now) <= 0) return null
    if (state && state.at && now - Number(state.at) < config.minIntervalMs) return null
    const model = pickModel(agent)
    if (!model) return null
    return await runSkillForge(ctx, model, logger, { config })
  } catch {
    return null
  }
}

export function skillForgeStatus(now = Date.now()) {
  const config = skillForgeConfig(null)
  const state = readForgeState()
  const used = state && state.day === todayOf(now) ? Number(state.count) || 0 : 0
  return {
    enabled: config.enabled,
    perDay: config.perDay,
    used,
    left: Math.max(0, config.perDay - used),
    autoAccept: config.autoAccept,
    minConfidence: config.minConfidence,
    staleDays: config.staleDays,
    lastAt: Number(state?.at) || 0,
    pending: readPendingCandidates().length,
    usage: skillUsageStats(now),
  }
}
