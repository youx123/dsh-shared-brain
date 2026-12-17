// 2026-12-17：反思→技能闭环（skill-forge.js）单测
// 覆盖：信号收集、候选解析、按置信度分流、待确认队列、休眠与唤醒、整理配额、模型抽取。
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const home = mkdtempSync(join(tmpdir(), 'sb-skill-forge-'))
process.env.DSH_HOME = home

const S = await import('../lib/store.js')
const DB = await import('../lib/db.js')
const F = await import('../lib/forge.js')
const SF = await import('../lib/skill-forge.js')
const REF = await import('../lib/reflect.js')

const results = []
const check = (name, ok, extra = '') => {
  results.push({ name, ok: Boolean(ok), extra })
  if (!ok) console.error('FAIL', name, extra)
}

function entry(id, text, extra = {}) {
  const now = Date.now()
  return { id, text, module: 'knowledge', tags: [], sourceRef: '', hits: 0, createdAt: now, updatedAt: now, ...extra }
}

// ── 1) collectForgeSignals：三类信号各归各位 ───────────────────────────
{
  const store = {
    entries: [
      entry('e1', '教训：先查再答', { tags: ['self-review'], sourceRef: '复盘', updatedAt: 300 }),
      entry('e2', '高命中知识', { hits: 5, updatedAt: 200 }),
      entry('e3', '低命中知识', { hits: 0, updatedAt: 100 }),
      entry('e4', '不是知识', { module: 'sentiment', hits: 9 }),
    ],
  }
  const proposals = [{ text: '改进建议一', count: 2 }, { text: '改进建议二', count: 1 }]
  const r = SF.collectForgeSignals(store, proposals, { maxSignals: 16 })
  const kinds = r.signals.map((s) => s.kind)
  check('提案进信号', r.signals.some((s) => s.kind === 'proposal' && s.text === '改进建议一' && s.count === 2))
  check('教训进信号', r.signals.some((s) => s.kind === 'lesson' && s.id === 'e:e1'))
  check('高命中知识进信号', r.signals.some((s) => s.kind === 'knowledge' && s.id === 'e:e2' && s.hits === 5))
  check('零命中知识不进', !kinds.includes('e:e3') && !r.signals.some((s) => s.id === 'e:e3'))
  check('非知识模块不进', !r.signals.some((s) => s.text === '不是知识'))
  check('计数正确', r.counts.proposals === 2 && r.counts.lessons === 1 && r.counts.knowledge === 1)
  check('签名稳定', r.signature === SF.collectForgeSignals(store, proposals, { maxSignals: 16 }).signature)
}

// ── 2) parseSkillCandidates：宽容解析 + 收紧校验 ────────────────────────
{
  const ok = SF.parseSkillCandidates('```json\n{"skills":[{"name":"配平氧化还原","when":"遇到配平题","steps":["标化合价","找升降价","配平电子"],"confidence":0.9,"evidence":["p:1","e:e1"]}]}\n```')
  check('剥离代码块解析', ok.length === 1 && ok[0].name === '配平氧化还原' && ok[0].steps.length === 3 && ok[0].confidence === 0.9)
  const bad = SF.parseSkillCandidates('{"skills":[{"name":"没步骤","steps":[]},{"name":"","steps":["x"]}]}')
  check('无步骤/无名丢弃', bad.length === 0)
  const clamp = SF.parseSkillCandidates('{"skills":[{"name":"x","steps":["a"],"confidence":9,"evidence":["a","b","c","d","e","f","g"]}]}')
  check('置信度夹到 1', clamp[0].confidence === 1)
  check('证据最多 6 条', clamp[0].evidence.length === 6)
  const many = SF.parseSkillCandidates(JSON.stringify({ skills: Array.from({ length: 5 }, (_, i) => ({ name: `技能${i}`, steps: ['做'], confidence: 0.5 })) }))
  check('最多 3 条候选', many.length === 3)
  check('垃圾输入返回空', SF.parseSkillCandidates('not json').length === 0 && SF.parseSkillCandidates('').length === 0)
}

// ── 3) applySkillCandidates：高置信入库 / 中置信待确认 / 低置信丢弃 ──────
{
  F.writeSkills({ skills: [] })
  SF.writePendingCandidates([])
  const result = SF.applySkillCandidates([
    { name: '自动技能', when: '什么时候', steps: ['一', '二'], confidence: 0.9, evidence: ['p:1'] },
    { name: '待确认技能', when: '什么时候', steps: ['一'], confidence: 0.5, evidence: [] },
    { name: '太弱技能', when: '什么时候', steps: ['一'], confidence: 0.1, evidence: [] },
  ])
  check('高置信自动入库', result.accepted.length === 1 && result.accepted[0].name === '自动技能')
  check('入库带来源与证据', result.accepted[0].source === '反思提炼' && result.accepted[0].evidence[0] === 'p:1')
  check('中置信进待确认', result.queued.length === 1 && result.queued[0].name === '待确认技能')
  check('低置信丢弃', result.dropped.some((d) => d.name === '太弱技能' && d.reason === 'low-confidence'))
  check('待确认队列落盘', SF.readPendingCandidates().length === 1)

  // 重复名不再入
  const dup = SF.applySkillCandidates([{ name: '自动技能', when: 'x', steps: ['y'], confidence: 0.9 }])
  check('与已有技能重名丢弃', dup.dropped.some((d) => d.name === '自动技能' && d.reason === 'duplicate'))
  const dupPending = SF.applySkillCandidates([{ name: '待确认技能', when: 'x', steps: ['y'], confidence: 0.9 }])
  check('与待确认重名丢弃', dupPending.dropped.some((d) => d.reason === 'duplicate'))

  // 确认 / 拒绝待确认
  const pending = SF.readPendingCandidates()
  const accepted = SF.acceptPendingCandidate(pending[0].id)
  check('确认后入库', accepted && accepted.name === '待确认技能' && F.findSkill('待确认技能'))
  check('确认后队列清空', SF.readPendingCandidates().length === 0)
  SF.applySkillCandidates([{ name: '要拒绝的', when: '', steps: ['a'], confidence: 0.5 }])
  const rej = SF.readPendingCandidates()[0]
  check('拒绝待确认返回 true', SF.rejectPendingCandidate(rej.id) === true && SF.readPendingCandidates().length === 0)
  check('未知 id 拒绝返回 false', SF.rejectPendingCandidate('fc_nope') === false)
}

// ── 4) 休眠与唤醒 ───────────────────────────────────────────────────────
{
  F.writeSkills({ skills: [] })
  const old = F.addSkill({ name: '休眠候选', when: '老技能', steps: ['一', '二'] })
  const store = F.readSkills()
  store.skills[0].createdAt = Date.now() - 40 * 24 * 3600 * 1000
  store.skills[0].updatedAt = store.skills[0].createdAt
  F.writeSkills(store)
  const swept = SF.sweepStaleSkills({ staleDays: 30 })
  check('长期零命中技能标休眠', swept === 1 && F.findSkill('休眠候选').dormant === true)
  check('休眠技能不匹配', F.matchSkills('老技能').length === 0)
  check('休眠技能不进摘要', !F.renderSkillDigest().includes('休眠候选'))
  check('休眠计入 forgeStatus', F.forgeStatus().dormant === 1 && F.forgeStatus().active === 0)
  F.bumpSkillHits(old.id)
  const after = F.findSkill('休眠候选')
  check('命中即唤醒并记 lastUsedAt', after.dormant === false && after.hits === 1 && after.lastUsedAt > 0)
  check('唤醒后能再次匹配', F.matchSkills('老技能').length === 1)
  // 用过的技能不再被休眠
  const again = SF.sweepStaleSkills({ staleDays: 30, now: Date.now() + 60 * 24 * 3600 * 1000 })
  check('用过的技能不被休眠', again === 0 && F.findSkill('休眠候选').dormant === false)
}

// ── 5) runSkillForge：配额 / 间隔 / 信号未变 / force / 模型抽取 ─────────
{
  F.writeSkills({ skills: [] })
  SF.writePendingCandidates([])
  SF.writeForgeState({})
  DB.setValue(SF.FORGE_CONFIG_KEY, {})
  S.writeStore({
    version: 1,
    entries: [
      entry('e1', '教训：先查再答', { tags: ['self-review'], sourceRef: '复盘' }),
      entry('e2', '高命中知识', { hits: 3 }),
    ],
  })
  REF.proposeImprovement({ text: '把教训整理成流程' })

  let calls = 0
  const ctx = {
    llm: {
      async *stream() {
        calls += 1
        yield {
          type: 'text-delta',
          text: JSON.stringify({
            skills: [
              { name: '整理教训流程', when: '复盘后', steps: ['收集教训', '写成步骤'], confidence: 0.9, evidence: ['p:1'] },
              { name: '弱候选', when: '偶尔', steps: ['看看'], confidence: 0.5, evidence: [] },
            ],
          }),
        }
        yield { type: 'finish', reason: { kind: 'stop' } }
      },
    },
  }
  const model = { provider: 'p', model: 'm' }
  const r1 = await SF.runSkillForge(ctx, model, null, { config: { minIntervalMs: 0 } })
  check('首次整理成功', r1.ok === true && r1.candidates === 2 && r1.accepted.length === 1 && r1.queued.length === 1)
  check('状态已记次数', SF.skillForgeStatus().used === 1)
  check('模型只调一次', calls === 1)

  const r2 = await SF.runSkillForge(ctx, model, null, { config: { minIntervalMs: 0 } })
  check('信号没变不重复跑', r2.ok === false && r2.reason === 'same-signals')

  const r3 = await SF.runSkillForge(ctx, model, null, { config: { minIntervalMs: 0 }, force: true })
  check('force 跳过相同信号检查', r3.ok === true && calls === 2)

  const r4 = await SF.runSkillForge(ctx, model, null, { config: { perDay: 2 } })
  check('额度用完停跑', r4.ok === false && r4.reason === 'quota')

  const r5 = await SF.runSkillForge(ctx, model, null, { config: { enabled: false } })
  check('关闭时停跑', r5.ok === false && r5.reason === 'disabled')

  const r6 = await SF.runSkillForge({ llm: { async *stream() { throw new Error('boom') } } }, model, null, { config: { minIntervalMs: 0 }, force: true })
  check('模型失败返回 model', r6.ok === false && r6.reason === 'model')

  const r7 = await SF.runSkillForge(ctx, null, null, { config: { minIntervalMs: 0 }, force: true })
  check('没有模型时返回 model', r7.ok === false && r7.reason === 'model')
}

// ── 6) maybeForgeSkills：没有模型直接跳过，有模型就走一次 ───────────────
{
  SF.writeForgeState({})
  DB.setValue(SF.FORGE_CONFIG_KEY, {})
  S.writeStore({
    version: 1,
    entries: [entry('e1', '教训：先查再答', { tags: ['self-review'], sourceRef: '复盘' }), entry('e2', '高命中知识', { hits: 3 })],
  })
  const noModel = await SF.maybeForgeSkills({ llm: {} }, { session: { requestHeader: () => ({}) } }, null)
  check('无模型不跑', noModel === null)
  const agent = { session: { requestHeader: () => ({ config: { provider: 'p', model: 'm' } }) } }
  const ctx = { llm: { async *stream() { yield { type: 'text-delta', text: '{"skills":[]}' }; yield { type: 'finish', reason: { kind: 'stop' } } } } }
  const ran = await SF.maybeForgeSkills(ctx, agent, null)
  check('有模型能自动整理', ran && ran.ok === true)
  check('整理后状态可查', SF.skillForgeStatus().lastAt > 0)
}

// ── 清理 ────────────────────────────────────────────────────────────────
try {
  DB.closeDb()
  rmSync(home, { recursive: true, force: true })
} catch {
  // 清理失败不影响结果
}

const failed = results.filter((r) => !r.ok)
console.log(failed.length === 0 ? `skill-forge: 全部通过（${results.length} 项）` : `skill-forge: ${failed.length}/${results.length} 失败`)
for (const f of failed) console.log('  FAIL:', f.name, f.extra)
process.exit(failed.length === 0 ? 0 : 1)
