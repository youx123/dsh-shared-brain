/**
 * 2026-12-17 三条增强回归：
 *   ① 知识主题补录 topicRecall（按书名/主题词/标签捞回书里的条目）
 *   ② 技能命中统计 skillUsageStats + 用过但长期闲置的休眠
 *   ③ 反思建议驱动调参 planTuning / collectReflectionHints（每条建议只消费一次）
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const SANDBOX = mkdtempSync(join(tmpdir(), 'sb-enhance-'))
process.env.DSH_HOME = SANDBOX

const { topicRecall } = await import('../lib/knowledge.js')
const F = await import('../lib/forge.js')
const SF = await import('../lib/skill-forge.js')
const AT = await import('../lib/auto-tune.js')

let pass = 0
let fail = 0
function test(name, fn) {
  try {
    const ok = typeof fn === 'function' ? fn() : fn
    if (ok === false) throw new Error('断言不成立')
    pass += 1
    console.log('  ✓', name)
  } catch (error) {
    fail += 1
    console.log('  ✗', name, '—', String(error?.message ?? error))
  }
}

// ── ① 主题补录 ───────────────────────────────────────────────────────
{
  const items = [
    { id: 'a', text: '都江堰是李冰父子主持修建的', sourceRef: '都江堰', weight: 2, tags: ['水利'], hits: 1 },
    { id: 'b', text: '都江堰分鱼嘴、飞沙堰、宝瓶口三部分', sourceRef: '都江堰', weight: 2, tags: ['水利'], hits: 0 },
    { id: 'b2', text: '都江堰岁修制度', sourceRef: '都江堰', weight: 1, tags: ['水利'], hits: 0 },
    { id: 'c', text: '泰山日出最好在玉皇顶看', sourceRef: '泰山攻略（一篇游记）', weight: 2, tags: ['爬山'], hits: 0 },
    { id: 'd', text: '今天天气不错', sourceRef: '日常', weight: 1, tags: [], hits: 0 },
    { id: 'x', text: '都江堰的归档条目', sourceRef: '都江堰', weight: 3, tags: ['水利'], archived: true },
  ]
  const r = topicRecall(items, '还记得都江堰怎么分水的吗', { limit: 4, perSource: 2 })
  test('主题词命中书名 → 返回该书条目', r.matched.includes('都江堰') && r.hits.length > 0)
  test('每本书最多 2 条', r.hits.filter((h) => h.item.sourceRef === '都江堰').length <= 2)
  test('归档条目不参与', r.hits.every((h) => h.item.id !== 'x'))
  test('无关条目不带出', r.hits.every((h) => h.item.id !== 'd' && h.item.id !== 'c'))
  test('书名带括号也能匹配', topicRecall(items, '泰山攻略里怎么写的', { limit: 3 }).matched.length > 0)
  test('标签也能触发', topicRecall([{ id: 't', text: '翻地要深', tags: ['种菜'], sourceRef: '' }], '种菜要注意啥').hits.length === 1)
  test('泛词不触发', topicRecall(items, '这个怎么弄', { limit: 3 }).hits.length === 0)
  test('太短的查询不触发', topicRecall(items, '啊', { limit: 3 }).hits.length === 0)
}

// ── ② 技能命中统计与闲置休眠 ─────────────────────────────────────────
{
  F.writeSkills({ skills: [] })
  const now = Date.now()
  const day = 24 * 3600 * 1000
  F.addSkill({ name: '老技能A', when: '场景A', steps: ['一', '二'] })
  F.addSkill({ name: '新技能B', when: '场景B', steps: ['三'] })
  const store = F.readSkills()
  store.skills[0].createdAt = now - 100 * day
  store.skills[0].updatedAt = store.skills[0].createdAt
  F.writeSkills(store)
  const hit = F.matchSkills('场景B')[0]
  test('匹配到场景B', hit && hit.name === '新技能B')
  F.bumpSkillHits(hit.id)
  const usage = F.skillUsageStats(now)
  test('统计有过用过的技能', usage.used === 1 && usage.neverUsed === 1 && usage.total === 2)
  test('命中有记录', usage.totalHits === 1 && usage.top.length === 1 && usage.top[0].name === '新技能B')
  test('近 7 天用过的算近期', usage.recentlyUsed === 1)
  test('forgeStatus 带 usage', F.forgeStatus().usage.used === 1)
  test('skillForgeStatus 带 usage', SF.skillForgeStatus(now).usage.used === 1)

  // 超过 3×staleDays 用过也休眠；默认 30 天 × 3 = 90 天，100 天前用过 → 休眠
  const oldStore = F.readSkills()
  const used = oldStore.skills.find((s) => s.name === '新技能B')
  used.lastUsedAt = now - 100 * day
  F.writeSkills(oldStore)
  const swept = SF.sweepStaleSkills({ staleDays: 30, now })
  test('用过但闲置超过 3 倍观察期的休眠', swept >= 1 && F.findSkill('新技能B').dormant === true)

  // 上次测试：用过但只过 60 天（<90 天）不能被误伤
  F.writeSkills({ skills: [] })
  const s2 = F.addSkill({ name: '近期用过', when: '场景C', steps: ['a'] })
  F.bumpSkillHits(s2.id)
  const again = SF.sweepStaleSkills({ staleDays: 30, now: Date.now() + 60 * day })
  test('近 60 天内用过的技能不休眠', again === 0 && F.findSkill('近期用过').dormant === false)
}

// ── ③ 反思建议驱动调参 ───────────────────────────────────────────────
{
  const hints = AT.collectReflectionHints([
    { text: '当用户消息为空或极短时，直接返回一句待命确认，不触发长回答', count: 2 },
    { text: '沉默轮次默认不产出回复，避免用进度复述填充对话', count: 1 },
    { text: '主动搭话太少，多搭话一点', count: 1 },
    { text: '今天天气不错', count: 1 },
  ])
  test('空输入/沉默建议 → 主动间隔上调', hints.hints.some((h) => h.key === 'intervalMs' && h.dir === 1))
  test('无关建议不产生 hint', hints.hints.every((h) => h.key !== 'judgePerDay' && h.key !== 'learnPerDay'))

  const now = Date.UTC(2026, 12, 17, 4, 0, 0)
  const base = {
    now,
    last: null,
    agentive: { intervalMs: 30 * 60 * 1000 },
    runtime: {},
    emotionConfig: {},
    judgeLog: {},
    learning: {},
    learnState: {},
  }
  const plan = AT.planTuning({ ...base, proposals: [{ text: '空输入时不要输出长回答，直接返回一句待命', count: 1 }] })
  test('反思建议推动主动间隔上调 25%（分钟取整）', plan.changes.some((c) => c.key === 'intervalMs' && c.to === 2280000 && c.to > 30 * 60 * 1000))
  test('plan 带 reflection 消费记录', Array.isArray(plan.reflection?.seen) && plan.reflection.seen.length === 1)

  const plan2 = AT.planTuning({
    ...base,
    last: { day: '2026-12-16', reflectionSeen: plan.reflection.seen },
    proposals: [{ text: '空输入时不要输出长回答，直接返回一句待命', count: 1 }],
  })
  test('同一条建议不会二次消费', plan2.changes.length === 0 && plan2.reflection.fresh === 0)

  const plan3 = AT.planTuning({
    ...base,
    proposals: [
      { text: '主动搭话太少，多搭话一点', count: 1 },
      { text: '主动搭话太多，别老出声', count: 1 },
    ],
  })
  test('同旋钮两个方向冲突 → 不调参数并记 notes', plan3.changes.length === 0 && plan3.notes.some((n) => n.includes('两个方向')))

  const plan4 = AT.planTuning({
    ...base,
    proposals: [{ text: '学习额度不够，多学一点', count: 1 }, { text: '联网学习太多，用不完', count: 1 }],
  })
  test('学习额度冲突 → 不动', plan4.changes.length === 0)

  const plan5 = AT.planTuning({
    ...base,
    agentive: { intervalMs: 5 * 60 * 1000 },
    proposals: [{ text: '空输入时不要输出长回答', count: 1 }],
  })
  test('反思建议会钳到硬边界', plan5.changes.every((c) => c.key !== 'intervalMs' || c.to <= AT.TUNE_LIMITS.intervalMs[1]))
}

try {
  rmSync(SANDBOX, { recursive: true, force: true })
} catch {
  // ignore
}

console.log(`\n通过 ${pass}，失败 ${fail}`)
if (fail > 0) process.exit(1)
