/**
 * 现在的时间。
 *
 * 2026-11-26：老大反馈「说错日期或时段」。查下来的情况是：这个插件给模型拼的
 * 五段提示词（人设 / 声音 / 能力 / 记忆 / 心情）里**没有一处写现在几点**，
 * 时间只能靠宿主自己在 system-reminder 里带一行、而且不保证每轮都有。
 * 模型手上没有可靠基准，就只能从记忆里那些「今天」「昨天」的旧说法里推，
 * 推出来的自然是错的。
 *
 * 所以这里单独出一段，每轮现算，走 systemPrompt.context（可变区）而不是
 * section（改写前缀缓存）。另外两条附带说明很重要：
 *   1. 记忆条目里的「今天/刚才」是**记录当时**的说法，不是现在；
 *   2. 明确禁止用「现在应该是…」这种推测替代这一行。
 */

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function pad(n) {
  return String(n).padStart(2, '0')
}

/** 凌晨 / 早上 / 上午 / 中午 / 下午 / 晚上 / 深夜 */
export function segmentOf(hour) {
  if (hour < 6) return '凌晨'
  if (hour < 9) return '早上'
  if (hour < 12) return '上午'
  if (hour < 14) return '中午'
  if (hour < 18) return '下午'
  if (hour < 22) return '晚上'
  return '深夜'
}

/** 一句话时间基准，给提示词用。now 可注，便于测试。 */
export function renderClockContext(now = new Date()) {
  const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  const week = WEEK[now.getDay()] ?? ''
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  return [
    `【现在的时间】${day} ${week} ${time}（${segmentOf(now.getHours())}）`,
    '- 说几号、星期几、上午下午晚上、还有「今天/昨天/前天」，一律以这一行为准，别凭记忆里的话推。',
    '- 记忆里写的「今天」「刚才」「昨天」是记下它那一刻的说法，不是现在。',
  ].join('\n')
}
