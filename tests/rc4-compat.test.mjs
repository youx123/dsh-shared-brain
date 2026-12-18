// 2026-12-18：DSH 0.3.0-rc.4 命令契约兼容测试。
// rc.4 的 commands.register handler 收到的是 CommandInvocation 对象（rawInput），
// 且只认 success / error 两种 kind。旧代码按数组读 args、返回 kind:'ok' 会直接炸。
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'

process.env.DSH_HOME = mkdtempSync(join(tmpdir(), 'sb-rc4-'))

const { registerCommands } = await import('../lib/commands.js')
const { isSameSiteRequest } = await import('../lib/bridge.js')

let handler = null
const ctx = {
  commands: {
    register: (def) => {
      if (def && typeof def.handler === 'function') handler = def.handler
    },
  },
  effect: (fn) => fn(),
}
registerCommands(ctx)

test('rc.4 CommandInvocation 对象（rawInput 字符串）能正常执行', async () => {
  assert.equal(typeof handler, 'function')
  const result = await handler({ rawInput: '/shared-memory remote-sync status' })
  assert.equal(result.kind, 'success')
  assert.match(result.text, /跨机同步/)
})

test('rawInput 带引号也能切分', async () => {
  const result = await handler({ rawInput: 'remote-sync "status"' })
  assert.equal(result.kind, 'success')
})

test('旧数组入参仍兼容', async () => {
  const result = await handler(['remote-sync', 'status'])
  assert.equal(result.kind, 'success')
})

test('未知子命令返回 error（不是 ok）', async () => {
  const result = await handler({ rawInput: 'remote-sync 乱写' })
  assert.equal(result.kind, 'error')
})

test('所有命令返回的 kind 只能是 success / error', async () => {
  const result = await handler({ rawInput: '啥也不是' })
  assert.ok(['success', 'error'].includes(result.kind))
})

test('无 Origin / Origin:null 的写接口请求被拒（rc.4 收紧）', () => {
  assert.equal(isSameSiteRequest({ headers: {} }), false)
  assert.equal(isSameSiteRequest({ headers: { origin: 'null' } }), false)
  assert.equal(isSameSiteRequest({ headers: { 'content-type': 'application/json' } }), false)
  assert.equal(isSameSiteRequest({ headers: { origin: 'http://127.0.0.1:49758' } }), true)
})
