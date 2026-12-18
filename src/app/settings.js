import { describeBytes, when } from '../vault/labels.js'
import { el, btn } from '../surfaces/dom.js'
import { equal } from '../data/model.js'
import { send } from '../data/store.js'
export function settingsPanel({
  panel,
  disabled,
  registry,
  appearance,
  busy,
  edit,
  say,
  apply,
  fail,
  store,
  assertPayload,
  trash,
  data,
  name,
}) {
  const modules = registry.modules
  function options(position = null) {
    const off = disabled()
    const p = panel('模块与数据')
    btn(p, '显示设置', () => appearance(), '修改卡片样式与字号', 'display-reset')
    const row = el('div', p, 'row backup')
    const folder = el('div', p, 'storage-info')
    btn(
      folder,
      '存储与自动备份 ›',
      async () => {
        if (await edit.finish()) await send({ op: 'storage.open' })
      },
      '选择本地目录、恢复笔记和校验备份',
      'display-reset',
    )
    const status = el('small', folder, '', '正在读取存储状态…')
    send({ op: 'storage.status' })
      .then((info) => {
        if (!info) {
          status.textContent = '请在扩展选项中管理目录'
          return
        }
        status.textContent =
          (info.name || '未选择本地目录') +
          ' · 本机数据 ' +
          describeBytes(info.bytes) +
          ' · ' +
          (info.error || (info.savedAt ? '最近备份 ' + when(info.savedAt) : '卸载前请先备份')) +
          (info.name && info.pending ? ' · 待备份 ' + info.pending + ' 条' : '')
        if (info.error) status.className = 'warn'
      })
      .catch(() => (status.textContent = '请在扩展选项中检查存储状态'))
    el('small', p, '', '关闭模块保留原记录。重新开启后自动恢复。')
    let refocus
    for (const m of registry.modules) {
      const line = el('label', p, 'toggle'),
        about = el('div', line)
      el('b', about, '', m.label)
      el('small', about, '', registry.errors.get(m.id) || m.description)
      const cb = el('input', line)
      if (position?.focus === m.id) refocus = cb
      cb.type = 'checkbox'
      cb.checked = !off.includes(m.id)
      cb.setAttribute('aria-label', m.label)
      cb.onchange = async () => {
        const pane = p.closest('.panel')
        const scroll = pane.scrollTop
        const keyboard = cb.matches(':focus-visible')
        cb.disabled = true
        try {
          if (
            busy() ||
            !(await edit.finish()) ||
            modules.some((x) => registry.live.has(x.id) && x.beforeDisable?.() === false)
          ) {
            say('请先完成当前操作')
            return
          }
          const next = cb.checked ? off.filter((v) => v !== m.id) : [...off, m.id]
          await send({ op: 'prefs', off: next })
          if (!equal(next, disabled())) apply(next)
        } catch (e) {
          fail(e)
        } finally {
          // Rebuilding modules replaces this panel. Keep the switch in reach,
          // without replacing a different panel that has since opened.
          if (p.isConnected || pane.hidden) options({ scroll, focus: keyboard ? m.id : '' })
        }
      }
    }
    btn(
      row,
      '导出备份',
      async () => {
        if (await edit.finish()) await store.export()
      },
      '含回收站和停用模块的数据',
      'primary',
    )
    const file = el('input', p)
    file.type = 'file'
    file.accept = '.json'
    file.hidden = true
    file.onchange = async () => {
      try {
        if (file.files.length) await store.restore(file.files[0], assertPayload)
      } catch (e) {
        fail(e)
      } finally {
        file.value = ''
      }
    }
    btn(row, '导入', () => file.click())
    btn(row, '回收站', () => {
      panel('回收站', (d) => {
        const items = data().filter((n) => n.deletedAt)
        if (!items.length) el('small', d, '', '回收站为空')
        for (const n of items) {
          const row = el('div', d, 'item')
          el('span', row, '', name(n).slice(0, 70))
          el(
            'small',
            row,
            '',
            n.page + ' · ' + new Date(n.createdAt ?? n.contentAt ?? n.updatedAt).toLocaleString(),
          )
          btn(row, '恢复', () => trash.restore(n))
        }
      })
    })
    el('small', p, 'item', '笔记保存在本机，卸载前请导出备份。')
    if (position?.scroll != null) p.closest('.panel').scrollTop = position.scroll
    refocus?.focus({ preventScroll: true })
  }
  return options
}
