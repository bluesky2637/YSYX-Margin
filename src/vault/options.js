import { openVault } from './database.js'
import { inspect, directory } from './format.js'
import { uid } from '../data/model.js'
import { describeBytes, when } from './labels.js'
const db = openVault()
const $ = (key) => document.getElementById(key)
const access = { mode: 'readwrite' }
let current,
  running = false
async function send(op, data = {}) {
  const result = await chrome.runtime.sendMessage({ op: 'vault.' + op, ...data })
  if (!result || result.error) throw Error(result?.error || '请刷新设置页后重试')
  return result.data
}
function say(text, error = false) {
  $('feedback').textContent = text
  $('feedback').classList.toggle('error', error)
}
async function refresh() {
  const info = await send('status')
  const binding = await db.meta.get('binding')
  current = binding?.handle
  const has = !!current
  const granted = has && (await current.queryPermission(access)) === 'granted'
  $('count').textContent = info.count + ' 条'
  $('size').textContent = describeBytes(info.bytes)
  $('last').textContent = when(info.savedAt)
  $('location').textContent = info.name || '未选择备份目录'
  $('pick').textContent = has ? '更换目录' : '选择目录'
  $('reauth').hidden = !has || granted
  for (const key of ['now', 'detach', 'zip']) $(key).hidden = !has
  const issue = info.error || (!granted && has ? '当前没有写入权限，请重新授权。' : '')
  $('state').textContent = !has
    ? '只读 · 待设置'
    : issue || info.locked
      ? '只读 · 待处理'
      : info.pending
        ? '待备份 ' + info.pending + ' 条'
        : '已启用'
  $('state').dataset.ok = has && !info.locked && !issue ? 'yes' : 'no'
  $('advice').textContent =
    issue ||
    (!has
      ? '请先选择扩展文件夹以外的笔记目录并允许读写。首次备份校验通过前，讲义仅可阅读，不能新建或修改笔记。'
      : '笔记修改后自动增量写入。卸载前请点「立即备份并校验」，确认成功后再移除扩展。')
  if (has && info.locked && !issue)
    $('advice').textContent = '请点「立即备份并校验」，成功后即可记录。'
  $('advice').classList.toggle('error', !!issue)
}
function action(key, fn) {
  $(key).onclick = async () => {
    if (running) return
    running = true
    for (const b of document.querySelectorAll('button')) b.disabled = true
    say('处理中，请保留此页面…')
    try {
      await fn()
    } catch (e) {
      say(
        e.name === 'AbortError' ? '已取消，原设置未变。' : e.message || '请检查文件夹授权',
        e.name !== 'AbortError',
      )
    } finally {
      await refresh().catch((e) => say(e.message, true))
      running = false
      for (const b of document.querySelectorAll('button')) b.disabled = false
    }
  }
}
action('pick', async () => {
  if (!window.showDirectoryPicker)
    throw Error(
      '浏览器不支持选择本地目录，请使用桌面版 Chrome 或 Edge。仍可在讲义中导出 JSON 备份。',
    )
  const handle = await window.showDirectoryPicker({ id: 'ysyx-notes', mode: 'readwrite' })
  if (
    (await handle.queryPermission(access)) !== 'granted' &&
    (await handle.requestPermission(access)) !== 'granted'
  )
    throw Error('未获得读写授权，原设置未变。')
  if (current && (await current.isSameEntry(handle))) {
    await send('backup')
    return say('已校验当前备份。')
  }
  const root = await directory(handle)
  const index = await inspect(root)
  if (index) {
    const count = Object.keys(index.records).length
    if (
      !confirm(
        '发现 ' +
          count +
          ' 条记录（含回收站），备份时间 ' +
          when(index.savedAt) +
          '。\n将先校验所有恢复文件，再补入本机缺少的记录。编号冲突会停止，不覆盖现有内容。空库同时恢复偏好。\n继续恢复并使用这个目录吗？',
      )
    )
      return say('已取消，未更改备份目录。')
  }
  const token = uid()
  const key = 'candidate:' + token
  await db.meta.put(handle, key)
  try {
    say('正在校验并连接目录…')
    const result = await send('connect', { token, commit: index?.commit || '' })
    say(
      (index ? '已恢复 ' + result.added + ' 条记录。' : '') +
        '本地备份已写入并通过校验。返回讲义即可记录。',
    )
  } finally {
    await db.meta.delete(key)
  }
})
action('reauth', async () => {
  if ((await current.requestPermission(access)) !== 'granted')
    throw Error('尚未授权。请保留正在编辑的讲义页。')
  await send('backup')
  say('授权已恢复，备份已通过校验。')
})
action('now', async () => {
  const result = await send('backup')
  say(
    result.pending
      ? '备份期间有新修改，稍后会继续写入。'
      : '已备份并校验 ' + result.count + ' 条记录及相关附件。',
  )
})
action('detach', async () => {
  if (
    !confirm(
      '断开后讲义将变为只读。请先保存编辑中的内容并确认备份完成。电脑上的文件会保留，确定断开吗？',
    )
  )
    return say('仍在使用原目录。')
  await send('detach')
  say('已断开。本地文件和扩展内的记录均已保留。')
})
async function portableArchive(handle) {
  const worker = new Worker('archive.js')
  try {
    return await new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) =>
        data.error ? reject(Error(data.error)) : resolve(data.bytes)
      worker.onerror = worker.onmessageerror = () =>
        reject(Error('无法启动备份线程，请检查扩展文件'))
      worker.postMessage(handle)
    })
  } finally {
    worker.terminate()
  }
}
action('zip', async () => {
  await send('backup')
  say('正在后台校验文件并压缩，请保留此页面…')
  const bytes = await portableArchive(current)
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'YSYX-Notes-' + new Date().toISOString().slice(0, 10) + '.zip'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
  say('已生成便携包。解压后选择 YSYX-Notes 文件夹即可恢复。')
})
refresh().catch((e) => say(e.message, true))
setInterval(() => {
  if (!document.hidden && !running) refresh().catch((e) => say(e.message, true))
}, 5000)
