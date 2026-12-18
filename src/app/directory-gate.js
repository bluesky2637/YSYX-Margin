import { STATUS } from '../vault/keys.js'
import { Store, send } from '../data/store.js'
import { imageUrl } from '../data/pictures.js'
import { drawing } from '../data/strokes.js'
import { btn, el } from '../surfaces/dom.js'

// Do not mount any editing modules until the background confirms a usable folder.
// Later pauses leave the same editor instances alive, including unsent drafts.
export function directoryGate(ui) {
  const { host } = ui
  let unlock,
    resumed,
    paused = false,
    revision = 0
  const first = new Promise((resolve) => {
    unlock = resolve
  })
  const box = el('section', ui, 'storage-gate')
  box.hidden = true
  box.setAttribute('aria-label', '笔记目录')
  const compact = btn(box, '只读 · 设置目录', () => fold(false), '展开笔记目录提示', 'storage-chip')
  const body = el('div', box, 'storage-body')
  const head = el('div', body, 'row')
  const title = el('strong', head)
  btn(head, '收起', () => fold(true), '收起提示，继续阅读讲义')
  const note = el('p', body)
  note.setAttribute('role', 'status')
  const actions = el('div', body, 'row')
  const choose = btn(
    actions,
    '选择笔记目录',
    async () => {
      choose.disabled = true
      try {
        await send({ op: 'storage.open' })
      } catch {
        note.textContent = '请在扩展管理页打开「扩展程序选项」，或刷新讲义后重试。'
      } finally {
        choose.disabled = false
      }
    },
    '打开存储与备份',
    'primary',
  )
  const list = el('div', body, 'storage-reader')
  async function readAction(fn) {
    try {
      await fn()
    } catch (e) {
      note.textContent = '读取失败，请保留原记录并重试。' + e.message
    }
  }
  const old = btn(actions, '查看旧笔记', async () => {
    if (!list.hidden) {
      list.hidden = true
      return
    }
    await readAction(() => readOnlyList(list))
  })
  const save = btn(
    actions,
    '导出备份',
    () => readAction(() => new Store().export()),
    '下载现有笔记和附件的 JSON 副本',
  )
  function fold(value) {
    compact.hidden = !value
    body.hidden = value
    if (value) list.hidden = true
  }
  function update(info) {
    const before = paused
    paused = !!info?.locked
    host.toggleAttribute('data-readonly', paused)
    box.hidden = !paused
    if (!paused) {
      box.remove()
      list.replaceChildren()
      list.hidden = true
      if (unlock) {
        unlock()
        unlock = null
      } else if (before) resumed?.()
      return
    }
    // Keep the launcher usable even if an existing editor has unsaved changes.
    if (!before) {
      ui.append(box)
      fold(false)
    }
    old.hidden = save.hidden = !info.count
    title.textContent = info.name ? '记录已暂停' : '先选目录，再记笔记'
    choose.textContent = info.name ? '检查目录' : '选择笔记目录'
    note.textContent =
      (info.error ||
        (info.name
          ? '请完成备份校验。'
          : '当前为只读模式。选好目录并完成备份后即可记录，卸载后已备份的文件仍会保留。')) +
      (unlock ? '' : ' 请保留此页，恢复后检查未保存的内容。')
  }
  async function check() {
    const request = ++revision
    try {
      const info = await send({ op: 'storage.status' })
      if (request === revision) update(info)
    } catch {
      if (request === revision)
        update({ locked: true, error: '无法读取笔记目录，请刷新讲义后重试。' })
    }
  }
  chrome.storage.onChanged.addListener((delta, area) => {
    if (area !== 'local' || !delta[STATUS]) return
    revision++
    const info = delta[STATUS].newValue
    if (typeof info?.locked === 'boolean') update(info)
    else check()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) check()
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check()
  })
  document.addEventListener(
    'dblclick',
    (e) => {
      if (
        paused &&
        e.target !== host &&
        !e.target.closest?.('a,button,input,textarea,[contenteditable]')
      )
        fold(false)
    },
    true,
  )
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      fold(true)
      compact.focus()
    }
  })
  check()
  return {
    first,
    paused: () => paused,
    onResume: (fn) => {
      resumed = fn
    },
  }
}

async function readOnlyList(list) {
  const store = new Store()
  await store.load()
  list.hidden = false
  list.replaceChildren()
  const filter = el('input', list)
  filter.type = 'search'
  filter.placeholder = '搜索旧笔记（含回收站）'
  filter.setAttribute('aria-label', '搜索旧笔记')
  const items = el('div', list)
  function draw() {
    items.replaceChildren()
    const query = filter.value.trim().toLowerCase()
    for (const n of [...store.map.values()].sort((a, b) => b.updatedAt - a.updatedAt)) {
      const label = n.payload.title || n.payload.word || n.summary || n.kind
      const text = [n.anchor.exact || n.anchor.q, n.payload.text || n.summary]
        .filter(Boolean)
        .join('\n')
      if (![label, text, n.page].join(' ').toLowerCase().includes(query)) continue
      const entry = el('details', items)
      el('summary', entry, '', (n.deletedAt ? '（回收站）' : '') + label)
      entry.ontoggle = async () => {
        if (!entry.open || entry.children.length > 1) return
        el('small', entry, '', n.page)
        el('div', entry, 'storage-text', text)
        for (const key of n.assetIds) {
          try {
            const data = await store.asset(key)
            if (n.kind !== 'ink' && !imageUrl.test(data)) throw Error()
            const img = el('img', entry)
            img.alt = n.kind === 'ink' ? '手写笔迹' : '笔记图片'
            img.src =
              n.kind === 'ink'
                ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(drawing(data))
                : data
          } catch {
            el('small', entry, '', '附件暂时不可用')
          }
        }
      }
    }
    if (!items.children.length) el('small', items, '', '没有匹配的记录')
  }
  filter.oninput = draw
  draw()
  filter.focus()
}
