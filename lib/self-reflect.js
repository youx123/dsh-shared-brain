/**
 * 自省（2026-12-02）：每天给自己写一篇小复盘，第二天看到的不是「我记了什么」，
 * 而是「我昨天做得怎么样」。
 *
 * 为什么要它：
 *   记忆只记「发生过什么」，不记「做得对不对」。所以同一个毛病会反复犯——
 *   比如「没有提问却主动展开」「报了个没跑过的验证」。复盘把教训单独存一份，
 *   每天注入一次，让模型先看到自己昨天栽在哪儿。
 *
 * 这一层不调模型：全是规则生成 + 真实计数，避免「自省」变成又一段套话。
 * 想让它更聪明，以后可以把 stats 交给模型改写，但底层数据必须是这里算的。
 */
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { readStore, brainDir } from './store.js'
import { getValue } from './db.js'
import { writeFileAtomicSync } from './atomic-write.js'
import { skillCount } from './forge.js'

const LOG_VERSION = 1
/** 只留最近 30 篇：再久的一年以前也没人翻，占地方。 */
const KEEP_ENTRIES = 30
/** 一天里最早什么时候能写：太早写等于把半天的活儿漏掉。 */
const EARLIEST_HOUR = 21
/** 距上次至少隔这么久才写第二篇（跨天没到 21 点也能补）。 */
const MIN_GAP_HOURS = 20

function logFile() {
  return join(brainDir(), 'reflect-log.json')
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

/** 本地日期。以前踩过 toISOString 的 UTC 坑，这里一律走本地。 */
function dayOf(ts) {
  const d = new Date(ts)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function clockOf(ts) {
  const d = new Date(ts)
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function readReflectLog() {
  const file = logFile()
  if (!existsSync(file)) return { version: LOG_VERSION, updatedAt: 0, entries: [] }
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    const entries = Array.isArray(raw?.entries) ? raw.entries : []
    return {
      version: LOG_VERSION,
      updatedAt: Number(raw?.updatedAt) || 0,
      entries: entries
        .filter((item) => item && typeof item.day === 'string' && Array.isArray(item.lines))
        .map((item) => ({
          day: String(item.day),
          at: Number(item.at) || 0,
          lines: item.lines.map((line) => String(line)).filter(Boolean).slice(0, 12),
          metrics: item.metrics && typeof item.metrics === 'object' ? item.metrics : {},
          source: String(item.source ?? 'auto'),
        })),
    }
  } catch {
    return { version: LOG_VERSION, updatedAt: 0, entries: [] }
  }
}

function writeReflectLog(log) {
  const entries = log.entries.slice(-KEEP_ENTRIES)
  const payload = { version: LOG_VERSION, updatedAt: Date.now(), entries }
  mkdirSync(brainDir(), { recursive: true })
  writeFileAtomicSync(logFile(), JSON.stringify(payload, null, 2))
  return payload
}

export function reflectEntryCount() {
  return readReflectLog().entries.length
}

export function latestReflection() {
  const entries = readReflectLog().entries
  return entries.length > 0 ? entries[entries.length - 1] : null
}

export function findReflection(day) {
  return readReflectLog().entries.find((item) => item.day === day) ?? null
}

/** 今天的真实计数。自省只准用这些数，不准编。 */
export function collectDailyStats(now = Date.now()) {
  const day = dayOf(now)
  const store = readStore()
  const entries = Array.isArray(store?.entries) ? store.entries : []
  const createdToday = entries.filter((entry) => dayOf(Number(entry.createdAt) || 0) === day).length
  const learnState = getValue('learnState')
  const learnCount = learnState && learnState.day === day ? Number(learnState.count) || 0 : 0
  const reflectState = getValue('reflectState')
  const proposals = Array.isArray(getValue('proposals')) ? getValue('proposals') : []
  const autoTune = getValue('autoTune')
  const tuneToday = autoTune && autoTune.day === day ? autoTune : null
  const proactiveStats = getValue('proactiveStats')
  const fired = proactiveStats && proactiveStats.day === day ? Number(proactiveStats.fired) || 0 : 0
  return {
    day,
    memoryTotal: entries.length,
    createdToday,
    learnCount,
    skillCount: skillCount(),
    /** 今天跑过几轮「复盘提案」（reflectState.count），跟下面的自省篇数不是一回事。 */
    proposalRounds: reflectState && reflectState.day === day ? Number(reflectState.count) || 0 : 0,
    proposalTotal: proposals.length,
    tuned: Boolean(tuneToday),
    tunedApplied: Array.isArray(tuneToday?.applied) ? tuneToday.applied.length : 0,
    fired,
    /** 自省日志里已经有几篇（含今天这篇）。 */
    reflectEntryTotal: reflectEntryCount(),
  }
}

/**
 * 把计数翻成几句人话。
 *
 * 原则：只说数、只说能对上的因果，不写「继续努力」这种没用的话。
 * 没做到的事直接写「空着」，别美化。
 */
export function buildDailyLines(stats) {
  const lines = []
  lines.push(`今天记了 ${stats.createdToday} 条，库共 ${stats.memoryTotal} 条；联网学习用掉 ${stats.learnCount} 条额度。`)
  if (stats.skillCount === 0) {
    lines.push('技能库还是空的 —— 记了一堆知识但一条都没固化成流程，等于白记。明天至少把最常用的那条写成步骤。')
  } else {
    lines.push(`技能库 ${stats.skillCount} 条，够不够用看明天有没有真调用。`)
  }
  if (stats.fired === 0) {
    lines.push('主动互动今天一次都没出声。')
  } else {
    lines.push(`主动互动出声 ${stats.fired} 次。`)
  }
  if (stats.tuned) {
    lines.push(stats.tunedApplied > 0 ? `调参动了 ${stats.tunedApplied} 处。` : '调参跑了但一项都没动，说明参数都在舒适区，也可能说明它看不出问题。')
  }
  if (stats.proposalTotal > 0) {
    lines.push(`累计攒了 ${stats.proposalTotal} 条自我改进建议，得看有没有真落地。`)
  }
  return lines
}

/**
 * 写一篇自省。同一天写了就覆盖（以最后一次为准），不重复堆。
 */
export function writeDailyReflection({ now = Date.now(), lines = null, metrics = null, source = 'auto' } = {}) {
  const day = dayOf(now)
  const stats = collectDailyStats(now)
  const entry = {
    day,
    at: now,
    lines: Array.isArray(lines) && lines.length > 0 ? lines.map((line) => String(line)).slice(0, 12) : buildDailyLines(stats),
    metrics: metrics && typeof metrics === 'object' ? metrics : stats,
    source,
  }
  const log = readReflectLog()
  const index = log.entries.findIndex((item) => item.day === day)
  if (index >= 0) log.entries[index] = entry
  else log.entries.push(entry)
  writeReflectLog(log)
  return entry
}

/**
 * 该不该现在写。
 * 规则：今天还没写、且（到 21 点之后 或 距上一篇已过 20 小时）。
 * 这样白天不打扰，晚上收工前留一笔；跨天忘写了，第二天一早就补上。
 */
export function shouldReflect(now = Date.now()) {
  const day = dayOf(now)
  const log = readReflectLog()
  if (log.entries.some((item) => item.day === day)) return { due: false, reason: '今天已经写过' }
  const hour = new Date(now).getHours()
  const last = log.entries.length > 0 ? log.entries[log.entries.length - 1] : null
  const gapHours = last ? (now - last.at) / 3600000 : Infinity
  if (hour < EARLIEST_HOUR && gapHours < MIN_GAP_HOURS) {
    return { due: false, reason: `还没到 ${EARLIEST_HOUR} 点，且上一篇只有 ${Math.round(gapHours)} 小时` }
  }
  return { due: true, reason: '' }
}

/** 到点了就自己写一篇。调用方不用管返回值。 */
export function maybeDailyReflect(now = Date.now(), logger = null) {
  const check = shouldReflect(now)
  if (!check.due) return null
  try {
    const entry = writeDailyReflection({ now })
    logger?.info?.(`自省已写下：${entry.day}`)
    return entry
  } catch (error) {
    logger?.warn?.(`自省没写成：${error instanceof Error ? error.message : String(error)}`)
    return null
  }
}

/**
 * 注入给模型的几句话：最近两篇自省（昨天 + 今天），加一句提醒别重复犯。
 */
export function renderReflectContext(now = Date.now()) {
  const log = readReflectLog()
  if (log.entries.length === 0) return ''
  const last = log.entries[log.entries.length - 1]
  const prev = log.entries.length > 1 ? log.entries[log.entries.length - 2] : null
  const today = dayOf(now)
  const blocks = []
  if (prev) blocks.push(`【${prev.day} 的自省】\n${prev.lines.map((line) => `- ${line}`).join('\n')}`)
  blocks.push(`【${last.day} 的自省】\n${last.lines.map((line) => `- ${line}`).join('\n')}`)
  const hint =
    last.day === today
      ? '（这是今天写的。说的毛病今天别再犯。）'
      : '（这是上一次的自省。今天有没有又栽在同一条上，自己心里有数。）'
  return [...blocks, hint].join('\n')
}

export function reflectStatus() {
  const log = readReflectLog()
  return {
    count: log.entries.length,
    updatedAt: log.updatedAt,
    latest: log.entries.length > 0 ? log.entries[log.entries.length - 1] : null,
  }
}
