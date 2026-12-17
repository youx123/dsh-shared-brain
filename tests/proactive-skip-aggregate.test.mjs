// 2026-12-17 审计第 5 条：自动互动闹钟的跳过计数按「一轮」聚合。
// 旧实现里同一轮 3 个会话被限流会记 3 次 skip，auto-tune 误以为「间隔太密」
// 把间隔一路拉大到 60 分钟；这里锁住新语义。
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const home = mkdtempSync(join(tmpdir(), 'sb-skip-aggregate-'))
process.env.DSH_HOME = home

const {
  startProactiveLoop,
  clearProactiveState,
  proactiveStatus,
  nudgeAgent,
} = await import('../lib/proactive.js')

const results = []
const check = (name, ok, extra = '') => results.push({ name, ok: Boolean(ok), extra })

// ── 假定时器：只接管 proactive 的自调度 setTimeout ────────────────────────
const timeouts = []
globalThis.setTimeout = (fn, ms) => {
  const handle = { unref() {}, __ms: ms }
  timeouts.push({ handle, fn, ms })
  return handle
}
globalThis.clearTimeout = (handle) => {
  const idx = timeouts.findIndex((t) => t.handle === handle)
  if (idx >= 0) timeouts.splice(idx, 1)
}

function runTicks(count = 1) {
  for (let i = 0; i < count; i += 1) {
    const next = timeouts.shift()
    if (!next) throw new Error('没有待触发的定时器')
    next.fn()
  }
}

// ── 构造数据 ──────────────────────────────────────────────────────────────
function mkAgent(id, cwd = `D:\\proj\\${id}`) {
  const sent = []
  const agent = {
    session: { header: { id, createdAt: Date.now(), title: `测试-${id}`, cwd } },
    followup: (message) => sent.push(message),
    inject: (message) => sent.push(message),
  }
  return { agent, sent }
}

function mkAgentive(overrides = {}) {
  return {
    enabled: true,
    scope: 'all',
    sessionIds: [],
    intervalMs: 15 * 60 * 1000,
    selfContinue: false,
    maxPerRound: 1,
    sameDirCooldownMs: -1,
    timeWindow: { enabled: false, start: '00:00', end: '23:59' },
    mood: { enabled: false, maxPerDay: 999, quietPeriodMs: 0, lowMood: 45, highMood: 78 },
    ...overrides,
  }
}

function mkCtx(agents) {
  return { agents: { list: () => agents } }
}

function mkOptions(agentive) {
  return {
    agentive,
    moodConfig: agentive.mood,
    getMoodState: () => null,
    getPending: () => [],
    getTitle: () => '',
    getEmotions: () => [],
  }
}

function reset() {
  clearProactiveState()
  timeouts.length = 0
}

// 1) 3 个会话、maxPerRound=1：本轮发 1 条，剩余 2 个是 budget 限流 → skipped 记 0
{
  reset()
  const { agent: a0 } = mkAgent('session-skip-1')
  const { agent: a1 } = mkAgent('session-skip-2')
  const { agent: a2 } = mkAgent('session-skip-3')
  const agents = [a0, a1, a2]
  const agentive = mkAgentive({ maxPerRound: 1 })
  startProactiveLoop(mkCtx(agents), mkOptions(agentive))
  runTicks(1)
  const st = proactiveStatus()
  check('发过一条的轮次不记 skip', st.fired === 1 && st.skipped === 0, `fired=${st.fired} skipped=${st.skipped}`)
}

// 2) 3 个会话都在时间窗外：本轮全 skip → 只记 1 次
{
  reset()
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes()
  const start = `${String(Math.floor(((nowMin + 120) % 1440) / 60)).padStart(2, '0')}:${String((nowMin + 120) % 60).padStart(2, '0')}`
  const end = `${String(Math.floor(((nowMin + 180) % 1440) / 60)).padStart(2, '0')}:${String((nowMin + 180) % 60).padStart(2, '0')}`
  const { agent: a0 } = mkAgent('session-window-1')
  const { agent: a1 } = mkAgent('session-window-2')
  const { agent: a2 } = mkAgent('session-window-3')
  const agentive = mkAgentive({ timeWindow: { enabled: true, start, end } })
  startProactiveLoop(mkCtx([a0, a1, a2]), mkOptions(agentive))
  runTicks(1)
  const st = proactiveStatus()
  check('全 skip 轮只记 1 次', st.fired === 0 && st.skipped === 1, `fired=${st.fired} skipped=${st.skipped}`)
}

// 3) 开关关掉：整轮只记 1 次 disabled
{
  reset()
  const { agent: a0 } = mkAgent('session-off-1')
  const { agent: a1 } = mkAgent('session-off-2')
  const agentive = mkAgentive({ enabled: false })
  startProactiveLoop(mkCtx([a0, a1]), mkOptions(agentive))
  runTicks(1)
  const st = proactiveStatus()
  check('关掉开关一轮只记 1 次', st.fired === 0 && st.skipped === 1, `fired=${st.fired} skipped=${st.skipped}`)
}

// 4) 非 tick 的直接调用（手动触发/单测）仍按次记 skip
{
  reset()
  const { agent: a0 } = mkAgent('session-direct-1')
  const ok = nudgeAgent(a0, {
    agentive: mkAgentive({ enabled: false }),
    sessionId: 'session-direct-1',
    moodConfig: mkAgentive().mood,
  })
  const st = proactiveStatus()
  check('非 tick 调用仍按次记', ok === false && st.skipped === 1, `ok=${ok} skipped=${st.skipped}`)
}

// 5) 同目录冷却：一轮里 2 个同目录会话，发 1 个、挡 1 个 → skipped 0、sameDirSkipped 1
{
  reset()
  const { agent: a0 } = mkAgent('session-dir-1', 'D:\\same-dir')
  const { agent: a1 } = mkAgent('session-dir-2', 'D:\\same-dir')
  const agentive = mkAgentive({ maxPerRound: 2, sameDirCooldownMs: 60 * 1000 })
  startProactiveLoop(mkCtx([a0, a1]), mkOptions(agentive))
  runTicks(1)
  const st = proactiveStatus()
  check('同目录限流不算 skip', st.fired === 1 && st.skipped === 0 && st.sameDirSkipped === 1, `fired=${st.fired} skipped=${st.skipped} sameDir=${st.sameDirSkipped}`)
}

// 6) 跨轮：下一轮两个同目录会话都被冷却挡住 → 整轮只记 1 次 skip
{
  reset()
  const { agent: a0 } = mkAgent('session-dir-3', 'D:\\same-dir-2')
  const { agent: a1 } = mkAgent('session-dir-4', 'D:\\same-dir-2')
  const agentive = mkAgentive({ maxPerRound: 2, sameDirCooldownMs: 60 * 1000 })
  startProactiveLoop(mkCtx([a0, a1]), mkOptions(agentive))
  runTicks(1)
  runTicks(1)
  const st = proactiveStatus()
  // sameDirSkipped 是跨轮累计的「同类计数」，前一个场景的值还在（clearProactiveState 不清它），所以看增量
  check('跨轮全被冷却挡住也只记 1 次', st.fired === 1 && st.skipped === 1 && st.sameDirSkipped - 1 === 3, `fired=${st.fired} skipped=${st.skipped} sameDir=${st.sameDirSkipped}`)
}

reset()
try {
  rmSync(home, { recursive: true, force: true })
} catch {
  // Windows 上 SQLite 句柄未释放，删不掉就算了
}

const failed = results.filter((r) => !r.ok)
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : '  ' + r.extra}`)
console.log(`\n${failed.length === 0 ? 'ALL PASS' : 'FAILED'} ${results.length - failed.length} passed, ${failed.length} failed`)
process.exit(failed.length === 0 ? 0 : 1)
