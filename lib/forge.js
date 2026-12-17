/**
 * 化形（2026-12-02）：把学到的东西固化成「可复用技能」。
 *
 * 记忆是死的，技能是活的。记下「氧化还原的实质是电子转移」只是知识；把它变成
 * 「遇到配平题先标化合价、再找升降价、最后配平电子」这种带步骤的流程，才算学会。
 *
 * 这一层不调模型，只做三件事：
 *   1. 存（skills.json，原子写）
 *   2. 查（按关键词匹配，给提示词挑相关的几条）
 *   3. 计数（境界里的「悟」维度用它 + 自省条数）
 *
 * 技能由谁产生：
 *   - 手动：`/shared-memory skill add 名字 | 什么时候用 | 步骤1;步骤2`
 *   - 以后自动：从 proposal / 复盘里提炼（还没做，先留接口 addSkill 供调用）
 */
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { brainDir } from './store.js'
import { writeFileAtomicSync } from './atomic-write.js'

const SKILLS_VERSION = 1
/** 名字与用途的长度上限：技能要能一眼看懂，写成长文就不是技能了。 */
const MAX_NAME = 40
const MAX_WHEN = 120
const MAX_STEP = 200
const MAX_STEPS = 8
const MAX_EVIDENCE = 6
/** 一次最多注入几条技能。多了会把提示词挤满，也会把注意力分散。 */
const INJECT_LIMIT = 4

function skillsFile() {
  return join(brainDir(), 'skills.json')
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function nowIso() {
  const d = new Date()
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
}

function cleanText(value, max) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

function cleanEvidence(value) {
  return (Array.isArray(value) ? value : [value])
    .map((item) => cleanText(item, MAX_WHEN))
    .filter(Boolean)
    .slice(0, MAX_EVIDENCE)
}

function newSkillId() {
  return `sk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}

/** 读技能库。文件不存在或坏了都当空库，不抛错 —— 这一层不能把插件拖崩。 */
export function readSkills() {
  const file = skillsFile()
  if (!existsSync(file)) return { version: SKILLS_VERSION, updatedAt: 0, skills: [] }
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    const skills = Array.isArray(raw?.skills) ? raw.skills : []
    return {
      version: SKILLS_VERSION,
      updatedAt: Number(raw?.updatedAt) || 0,
      skills: skills
        .filter((item) => item && typeof item.name === 'string')
        .map((item) => ({
          id: String(item.id ?? newSkillId()),
          name: cleanText(item.name, MAX_NAME),
          when: cleanText(item.when, MAX_WHEN),
          steps: (Array.isArray(item.steps) ? item.steps : []).map((s) => cleanText(s, MAX_STEP)).filter(Boolean).slice(0, MAX_STEPS),
          source: cleanText(item.source, MAX_WHEN),
          hits: Number(item.hits) || 0,
          confidence: Number.isFinite(Number(item.confidence)) ? Number(item.confidence) : 0,
          evidence: cleanEvidence(item.evidence),
          lastUsedAt: Number(item.lastUsedAt) || 0,
          dormant: Boolean(item.dormant),
          createdAt: Number(item.createdAt) || 0,
          updatedAt: Number(item.updatedAt) || 0,
        })),
    }
  } catch {
    return { version: SKILLS_VERSION, updatedAt: 0, skills: [] }
  }
}

export function writeSkills(store) {
  const payload = {
    version: SKILLS_VERSION,
    updatedAt: Date.now(),
    skills: Array.isArray(store?.skills) ? store.skills : [],
  }
  mkdirSync(brainDir(), { recursive: true })
  writeFileAtomicSync(skillsFile(), JSON.stringify(payload, null, 2))
  return payload
}

/**
 * 加一条技能。名字重复不报错，直接覆盖那条（改同一条技能比留两条互相矛盾的强）。
 */
export function addSkill({ name, when = '', steps = [], source = '', confidence, evidence } = {}) {
  const cleanName = cleanText(name, MAX_NAME)
  if (!cleanName) throw new Error('技能名不能为空')
  const cleanSteps = (Array.isArray(steps) ? steps : [steps]).map((s) => cleanText(s, MAX_STEP)).filter(Boolean).slice(0, MAX_STEPS)
  if (cleanSteps.length === 0) throw new Error('技能至少要有一个步骤')
  const store = readSkills()
  const at = Date.now()
  const existing = store.skills.find((item) => item.name === cleanName)
  if (existing) {
    existing.when = cleanText(when, MAX_WHEN) || existing.when
    existing.steps = cleanSteps
    existing.source = cleanText(source, MAX_WHEN) || existing.source
    if (Number.isFinite(Number(confidence))) existing.confidence = Number(confidence)
    const cleanEv = cleanEvidence(evidence)
    if (cleanEv.length > 0) existing.evidence = cleanEv
    existing.dormant = false
    existing.updatedAt = at
    writeSkills(store)
    return existing
  }
  const skill = {
    id: newSkillId(),
    name: cleanName,
    when: cleanText(when, MAX_WHEN),
    steps: cleanSteps,
    source: cleanText(source, MAX_WHEN),
    hits: 0,
    confidence: Number.isFinite(Number(confidence)) ? Number(confidence) : 0,
    evidence: cleanEvidence(evidence),
    lastUsedAt: 0,
    dormant: false,
    createdAt: at,
    updatedAt: at,
  }
  store.skills.push(skill)
  writeSkills(store)
  return skill
}

export function removeSkill(idOrName) {
  const store = readSkills()
  const key = String(idOrName ?? '').trim()
  const before = store.skills.length
  store.skills = store.skills.filter((item) => item.id !== key && item.name !== key)
  if (store.skills.length !== before) writeSkills(store)
  return before - store.skills.length
}

export function findSkill(idOrName) {
  const key = String(idOrName ?? '').trim()
  return readSkills().skills.find((item) => item.id === key || item.name === key) ?? null
}

/** 用了就记一笔命中，以后可以按使用频率排序。 */
export function bumpSkillHits(id) {
  const store = readSkills()
  const skill = store.skills.find((item) => item.id === id)
  if (!skill) return false
  skill.hits += 1
  skill.lastUsedAt = Date.now()
  skill.dormant = false
  writeSkills(store)
  return true
}

export function skillCount() {
  return readSkills().skills.filter((item) => !item.dormant).length
}

/**
 * 全部技能被调用的总次数（2026-12-03）。
 *
 * 境界的「悟」以前只数技能条数，于是「写了一条躺库里没人用」和「天天照着做」
 * 一样算分 —— 这等于奖励囤积。把它算进来，技能才真的活起来。
 */
export function skillHitTotal() {
  return readSkills().skills.reduce((sum, skill) => sum + (Number(skill.hits) || 0), 0)
}

/**
 * 最长公共子串长度。用来判断「用户这句话」跟「技能名/用途」有没有实质重叠。
 *
 * 为什么不用分词：中文没有空格，切出来经常是整句，`includes` 永远不命中。
 * 子串重叠对短句更稳：「这道化学题要配平氧化还原」×「配平氧化还原反应」→ 6。
 */
function longestCommonSubstring(a, b) {
  const s = String(a ?? '')
  const t = String(b ?? '')
  if (!s || !t) return 0
  let best = 0
  let prev = new Array(t.length + 1).fill(0)
  for (let i = 1; i <= s.length; i += 1) {
    const cur = new Array(t.length + 1).fill(0)
    for (let j = 1; j <= t.length; j += 1) {
      if (s[i - 1] === t[j - 1]) {
        cur[j] = (prev[j - 1] ?? 0) + 1
        if (cur[j] > best) best = cur[j]
      }
    }
    prev = cur
  }
  return best
}

/** 同一句话里命中的独立片段数，避免一条长技能名把所有技能都压下去。 */
function overlapScore(query, skill) {
  const nameHit = longestCommonSubstring(query, skill.name)
  const whenHit = longestCommonSubstring(query, skill.when)
  const stepHit = skill.steps.reduce((max, step) => Math.max(max, longestCommonSubstring(query, step)), 0)
  // 名字重叠权重最高；用途次之；步骤最短只作补充。
  const score = nameHit * 3 + whenHit * 2 + stepHit
  // 长度太短的重叠没意义（「化学」「今天」这种）。至少 3 个字才算数。
  return nameHit >= 3 || whenHit >= 3 || stepHit >= 4 ? score : 0
}

/**
 * 按关键词挑相关技能。
 *
 * 匹配方式是「粗糙但可解释」：算最长公共子串长度 + 命中片段数，命中多的排前面。
 * 宁可漏，不要硬凑 —— 注错一条技能比不注入更糟，模型会照着错流程干。
 */
export function matchSkills(text, limit = INJECT_LIMIT) {
  const query = String(text ?? '').trim()
  if (query.length < 2) return []
  const scored = []
  for (const skill of readSkills().skills) {
    if (skill.dormant) continue
    const score = overlapScore(query, skill)
    if (score > 0) scored.push({ skill, score })
  }
  scored.sort((a, b) => b.score - a.score || b.skill.hits - a.skill.hits)
  return scored.slice(0, limit).map((item) => item.skill)
}

function renderOne(skill) {
  const head = skill.when ? `${skill.name}（什么时候用：${skill.when}）` : skill.name
  const body = skill.steps.map((step, index) => `${index + 1}. ${step}`).join('\n')
  return `- ${head}\n${body}`
}

/** 技能库概要：注入给模型，让它知道手上有什么家伙。 */
export function renderSkillDigest() {
  const active = readSkills().skills.filter((item) => !item.dormant)
  const skills = active.slice(0, 8)
  if (skills.length === 0) return ''
  const lines = skills.map((skill) => (skill.when ? `- ${skill.name}：${skill.when}` : `- ${skill.name}`))
  return [
    '【已固化的技能】',
    ...lines,
    `（共 ${active.length} 条。要用哪条就按它的步骤做，别自己临时编流程。）`,
  ].join('\n')
}

/** 命中当前话题的几条技能，展开步骤注入。 */
export function renderMatchedSkills(text) {
  const matched = matchSkills(text)
  if (matched.length === 0) return ''
  return ['【眼下可能用得上的技能】', matched.map(renderOne).join('\n')].join('\n')
}

/**
 * 2026-12-03：命中即「调用」。
 *
 * 以前只注入一份清单（名字 + 什么时候用），步骤从来不展开、hits 也一直是 0 ——
 * 写了等于没写，境界里的「悟」自然不动。这里把「命中 → 展开 → 计数」接成一条：
 * 调用方拿到 ids 后自己记命中（写盘放在调用方，这里保持纯函数）。
 */
export function takeMatchedSkills(text) {
  const matched = matchSkills(text)
  if (matched.length === 0) return { text: '', ids: [] }
  return {
    text: ['【眼下可能用得上的技能】', matched.map(renderOne).join('\n')].join('\n'),
    ids: matched.map((skill) => skill.id),
  }
}

export function forgeStatus() {
  const store = readSkills()
  const active = store.skills.filter((item) => !item.dormant)
  const dormant = store.skills.filter((item) => item.dormant)
  return {
    count: active.length,
    active: active.length,
    dormant: dormant.length,
    updatedAt: store.updatedAt,
    usage: skillUsageStats(),
    skills: store.skills.map(({ id, name, when, hits, dormant: isDormant, confidence, evidence, lastUsedAt, createdAt }) => ({
      id, name, when, hits, dormant: Boolean(isDormant), confidence, evidence, lastUsedAt, createdAt,
    })),
  }
}

/**
 * 技能命中统计（2026-12-17）：光看「库里几条」分不出「天天用」和「写完躺平」。
 * 这里汇总：命中最多的技能、用过/没用过的条数、闲置多久没动过。
 */
export function skillUsageStats(now = Date.now()) {
  const store = readSkills()
  const skills = store.skills
  const active = skills.filter((item) => !item.dormant)
  const used = skills.filter((item) => (Number(item.hits) || 0) > 0)
  const recentWindow = now - 7 * 24 * 60 * 60 * 1000
  const recentlyUsed = used.filter((item) => (Number(item.lastUsedAt) || 0) >= recentWindow)
  const totalHits = skills.reduce((sum, item) => sum + (Number(item.hits) || 0), 0)
  const top = [...skills]
    .filter((item) => (Number(item.hits) || 0) > 0)
    .sort((a, b) => (b.hits - a.hits) || (b.lastUsedAt - a.lastUsedAt))
    .slice(0, 5)
    .map((item) => ({ id: item.id, name: item.name, hits: item.hits, lastUsedAt: item.lastUsedAt }))
  const idleDays = used.map((item) => {
    const last = Number(item.lastUsedAt) || 0
    return last > 0 ? Math.floor((now - last) / (24 * 60 * 60 * 1000)) : 0
  })
  return {
    total: skills.length,
    active: active.length,
    dormant: skills.length - active.length,
    used: used.length,
    neverUsed: skills.length - used.length,
    recentlyUsed: recentlyUsed.length,
    totalHits,
    maxIdleDays: idleDays.length > 0 ? Math.max(...idleDays) : 0,
    top,
  }
}
