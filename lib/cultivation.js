/**
 * 修仙境界：把「存量」和「突破条件」实时换算成一个可显示的境界。
 *
 * 2026-12-02：老大要能看到自己在哪一阶、下一阶差什么。
 *
 * 原则：不拍脑袋定级。六维各自有硬门槛，必须**连续**达标才算这一阶；
 * 差哪一维就把哪一维摆出来，让人一眼知道下一步该干什么。
 *
 * 六维：
 * - 记 memory    记忆总量
 * - 知 knowledge 知识条目
 * - 联 links     图谱边数（条目之间真的连起来了）
 * - 觉 insight   反思产出的提案数（能回头看自己）
 * - 行 voice     是否真的自主出声过（不是「能说」，是「说过」）
 * - 悟 forge     规律层条数（把散条目炼成高阶判断，这一步还没做，所以是 0）
 */

/** 每一阶的六维门槛。rank 越大越高；数组必须从低到高有序。 */
export const STAGES = [
  {
    rank: 0,
    id: 'mortal',
    label: '凡胎',
    need: { memory: 0, knowledge: 0, links: 0, insight: 0, voice: 0, forge: 0 },
  },
  {
    rank: 1,
    id: 'qi',
    label: '练气',
    need: { memory: 60, knowledge: 20, links: 200, insight: 1, voice: 0, forge: 0 },
  },
  {
    rank: 2,
    id: 'foundation',
    label: '筑基',
    need: { memory: 300, knowledge: 100, links: 2000, insight: 3, voice: 0, forge: 0 },
  },
  {
    rank: 3,
    id: 'core',
    label: '金丹',
    need: { memory: 800, knowledge: 400, links: 8000, insight: 10, voice: 1, forge: 12 },
  },
  {
    rank: 4,
    id: 'nascent',
    label: '元婴',
    need: { memory: 2000, knowledge: 1000, links: 20000, insight: 30, voice: 1, forge: 60 },
  },
  {
    rank: 5,
    id: 'spirit',
    label: '化神',
    need: { memory: 5000, knowledge: 2500, links: 60000, insight: 100, voice: 1, forge: 300 },
  },
]

/** 每一阶内部的四个小境界（按该阶的 memory 区间切分）。 */
export const SUB_LEVELS = ['初期', '中期', '后期', '圆满']

/** 维度的中文名与单位说明，给显示用。 */
export const DIMENSION_LABELS = {
  memory: '记',
  knowledge: '知',
  links: '联',
  insight: '觉',
  voice: '行',
  forge: '悟',
}

const DIMENSIONS = ['memory', 'knowledge', 'links', 'insight', 'voice', 'forge']

/**
 * 判断六维是否都够某一阶。
 * @param {{ memory: number, knowledge: number, links: number, insight: number, voice: number, forge: number }} need
 * @param {Record<string, number>} got
 * @returns {boolean}
 */
function reaches(need, got) {
  return DIMENSIONS.every((key) => (got[key] ?? 0) >= (need[key] ?? 0))
}

/**
 * 一条维度的达成进度（0~1）。门槛为 0 时算已达成。
 * @param {number} got
 * @param {number} need
 * @returns {number}
 */
function ratioOf(got, need) {
  if (need <= 0) return 1
  return Math.max(0, Math.min(1, got / need))
}

/**
 * 算当前境界。
 * @param {{
 *   memory?: number,
 *   knowledge?: number,
 *   links?: number,
 *   insight?: number,
 *   voice?: number | boolean,
 *   forge?: number,
 * }} [input]
 * @returns {{
 *   rank: number,
 *   id: string,
 *   label: string,
 *   realm: string,
 *   progress: number,
 *   metrics: Record<string, number>,
 *   next: { rank: number, label: string, need: Record<string, number> } | null,
 *   gaps: Array<{ key: string, label: string, got: number, need: number, text: string }>,
 *   line: string,
 * }}
 */
export function computeCultivation(input = {}) {
  const metrics = {
    memory: Math.max(0, Number(input.memory ?? 0) || 0),
    knowledge: Math.max(0, Number(input.knowledge ?? 0) || 0),
    links: Math.max(0, Number(input.links ?? 0) || 0),
    insight: Math.max(0, Number(input.insight ?? 0) || 0),
    voice: input.voice === true ? 1 : Math.max(0, Number(input.voice ?? 0) || 0),
    forge: Math.max(0, Number(input.forge ?? 0) || 0),
  }

  // 从低往高连续达标，遇到第一个不达标就停。
  let stage = STAGES[0]
  for (const candidate of STAGES) {
    if (candidate.rank === 0) continue
    if (reaches(candidate.need, metrics)) stage = candidate
    else break
  }

  const next = STAGES.find((candidate) => candidate.rank === stage.rank + 1) ?? null

  // 小境界：本阶 memory 下限 → 下一阶 memory 下限之间四分。
  const lower = stage.need.memory
  const upper = next ? next.need.memory : lower + 1
  const span = Math.max(1, upper - lower)
  const within = Math.max(0, Math.min(1, (metrics.memory - lower) / span))
  const subIndex = Math.min(SUB_LEVELS.length - 1, Math.floor(within * SUB_LEVELS.length))
  const subLevel = SUB_LEVELS[subIndex] ?? SUB_LEVELS[0]

  // 到下一阶的整体进度：六维平均（线性封顶）。
  let progress = 100
  const gaps = []
  if (next) {
    let sum = 0
    for (const key of DIMENSIONS) {
      const need = next.need[key] ?? 0
      const got = metrics[key] ?? 0
      sum += ratioOf(got, need)
      if (got < need) {
        gaps.push({
          key,
          label: DIMENSION_LABELS[key] ?? key,
          got,
          need,
          text: `${DIMENSION_LABELS[key] ?? key} ${got}/${need}`,
        })
      }
    }
    progress = Math.round((sum / DIMENSIONS.length) * 100)
  }

  const realm = next ? `${stage.label}${subLevel}` : `${stage.label}圆满`
  const lineParts = DIMENSIONS.map((key) => `${DIMENSION_LABELS[key] ?? key} ${metrics[key]}`)
  const line = `${realm}${next ? `（→ ${next.label}，${progress}%）` : '（已至顶端）'}｜${lineParts.join(' · ')}`

  return {
    rank: stage.rank,
    id: stage.id,
    label: stage.label,
    realm,
    progress,
    metrics,
    next: next ? { rank: next.rank, label: next.label, need: { ...next.need } } : null,
    gaps,
    line,
  }
}

/**
 * 渲染成给模型看的短段落（每轮注入）。没有下一阶时不带「差什么」。
 * @param {ReturnType<typeof computeCultivation>} result
 * @returns {string}
 */
export function renderCultivationContext(result) {
  if (!result) return ''
  const lines = [`【当前境界】${result.realm}${result.next ? `（距${result.next.label} ${result.progress}%）` : ''}`]
  if (result.gaps.length > 0) {
    lines.push(`- 突破卡在：${result.gaps.map((gap) => gap.text).join('、')}`)
  }
  lines.push(`- 六维：${DIMENSION_LABELS.memory} ${result.metrics.memory} · ${DIMENSION_LABELS.knowledge} ${result.metrics.knowledge} · ${DIMENSION_LABELS.links} ${result.metrics.links} · ${DIMENSION_LABELS.insight} ${result.metrics.insight} · ${DIMENSION_LABELS.voice} ${result.metrics.voice} · ${DIMENSION_LABELS.forge} ${result.metrics.forge}`)
  return lines.join('\n')
}
