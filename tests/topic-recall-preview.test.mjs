// 回归：主题补录在 recallFor 里不能因为未定义变量而整轮召回失败
// （2026-12-18：0.10.48 引入 topicRecall 后，index.js 漏 import KNOWLEDGE_MODULE，
//  catch 里又用了未定义的 logger，把原始错误盖成「logger is not defined」。）
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const home = mkdtempSync(join(tmpdir(), 'sb-topic-preview-'))
process.env.DSH_HOME = home

const { writeStore } = await import('../lib/store.js')
const { recallPreview } = await import('../lib/index.js')

let pass = 0
let fail = 0
const check = (name, cond, extra = '') => {
  if (cond) {
    pass += 1
    console.log('PASS  ' + name)
  } else {
    fail += 1
    console.log('FAIL  ' + name + '  ' + extra)
  }
}

const now = Date.now()
writeStore({
  version: 1,
  updatedAt: now,
  entries: [{
    id: 'topic1',
    // 正文里刻意不出现「都江堰」，只能靠主题补录命中
    text: '鱼嘴分水堤把岷江分成内外二江，飞沙堰泄洪排沙',
    module: 'knowledge',
    tags: ['都江堰'],
    weight: 0.8,
    lifetime: 'permanent',
    expiresAt: 0,
    pinned: false,
    source: 'auto',
    createdAt: now - 1000,
    updatedAt: now - 1000,
    hits: 0,
    sourceRef: '都江堰·8条',
  }],
})

const preview = recallPreview('请问还记得都江堰怎么分水的吗')
check('召回预览不抛错', !String(preview.rendered ?? '').startsWith('召回预览失败'), String(preview.rendered ?? ''))
check('主题补录能带回条目', preview.hits.some((h) => h.id === 'topic1'), JSON.stringify(preview.hits))

// Windows 上 SQLite 句柄未释放时 rmSync 会抛 EPERM；临时目录留给系统清理
console.log(`\nRESULT pass=${pass} fail=${fail}`)
process.exit(fail === 0 ? 0 : 1)
