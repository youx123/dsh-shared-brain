/**
 * Cordis 4 兼容：`ctx.root` 不能直接读。
 *
 * 2026-11-26：DSH 0.2.3 把 Cordis 升到 4.0.0-rc.12，`ctx.root` 收紧了 ——
 * 没在 `inject` 里声明就要报 `cannot get property "root" without inject`。
 *
 * 以前的写法是 `for (const owner of [ctx, ctx?.root])`：数组字面量求值那一刻
 * 就去读 `ctx.root`，抛在 try/catch 外面，兜不住。proactive.js 的 tick 因此
 * 每次都炸（`proactive.runtime.lastError` 里就是这句，`fired` 永远是 0），
 * sessions.js 的服务查找也一样。
 *
 * 这里把「读 root」这一步单独包起来：读不到就只用自己的 ctx，功能降级但不炸。
 */

/** 找到能查服务的 owner 列表：[ctx, ctx.root(如果读得到且不是自己)]。 */
export function ownersOf(ctx) {
  const owners = []
  if (!ctx) return owners
  owners.push(ctx)
  let root
  try {
    root = ctx.root
  } catch {
    // Cordis 4：没有 inject 声明时读 root 会抛错，当它不存在
    root = undefined
  }
  if (root && root !== ctx && !owners.includes(root)) owners.push(root)
  return owners
}
