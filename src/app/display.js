import { shortcuts, sections } from './settings-sections.js'
import { reading } from '../surfaces/reading.js'
import { btn, el } from '../surfaces/dom.js'
import css from './display.css'
import { preferences } from '../data/display.js'
export function displaySettings({ ui, modules, live, panel, options, invalidate }) {
  el('style', ui, '', css)
  // Resolve optional contributions once so storage and the panel share the same schema.
  const extra = modules.flatMap((m) =>
    Object.entries(m.extraDisplay || {}).map(([id, display]) => ({ id, display, owner: m.id })),
  )
  modules = [reading, ...modules, ...extra].map((m) => {
    const d = m.display
    if (!d?.fieldsFor) return m
    return { ...m, display: { ...d, fields: { ...d.fields, ...d.fieldsFor(modules) } } }
  })
  let refresh
  const prefs = preferences(modules, chrome.storage, (owners) => {
    invalidate(owners)
    refresh?.()
  })
  function open(initial) {
    const groups = modules.filter((m) => m.display && (m === reading || live.has(m.owner || m.id)))

    const root = panel('显示设置')
    root.className = 'display-ui'
    const tabs = el('div', root, 'display-tabs')
    tabs.setAttribute('role', 'group')
    tabs.setAttribute('aria-label', '设置分类')
    const content = el('div', root, 'display-content')
    const nav = new Map()
    const frequent = shortcuts(groups)

    function select(m) {
      const def = m?.display
      for (const [id, b] of nav) b.setAttribute('aria-pressed', String(id === (m?.id ?? 'quick')))
      content.replaceChildren()
      root.closest('.panel').scrollTop = 0
      def?.helpView?.(content)
      const demo = el('div', content, 'display-demo')
      demo.inert = true
      const controls = []
      function fieldRow(parent, group, id) {
        const field = group.display.fields[id]
        const row = el('label', parent, 'display-row')
        el('span', row, '', field.label)
        const s = el(field.type === 'color' ? 'input' : 'select', row)
        s.setAttribute('aria-label', field.label)
        if (field.type === 'color') s.type = 'color'
        else
          for (const [value, label] of Object.entries(field.choices))
            el('option', s, '', label).value = value
        s.onchange = async () => {
          try {
            await prefs.set(group.id, { [id]: s.value })
          } catch (err) {
            refresh?.()
            ui.dispatchEvent(new CustomEvent('margin-error', { detail: err }))
          }
        }
        controls.push({ group, id, s })
      }
      if (!m) {
        for (const [group, id] of frequent) fieldRow(content, group, id)
        el('small', content, 'display-tip', '更多选项见各分类下的「高级设置」。')
      } else {
        const { primary, advanced } = sections(m)
        for (const id of primary) fieldRow(content, m, id)
        if (advanced.length) {
          const extra = el('details', content, 'display-advanced')
          const label = el('summary', extra)
          el('span', label, '', '高级设置')
          el('small', label, '', advanced.length + ' 项')
          for (const id of advanced) fieldRow(extra, m, id)
        }
        if (def.previewAfter) content.append(demo)
        el('small', content, 'display-tip', def.help)
        btn(
          content,
          '恢复本组默认',
          () =>
            prefs.set(
              m.id,
              Object.fromEntries(Object.entries(def.fields).map(([k, f]) => [k, f.initial])),
            ),
          '重置本组的常用和高级选项',
          'display-reset',
        )
      }
      refresh = () => {
        if (!root.isConnected) {
          refresh = null
          return
        }
        const cache = new Map()
        for (const { group, id, s } of controls) {
          if (!cache.has(group.id)) cache.set(group.id, prefs.read(group.id))
          const settings = cache.get(group.id)
          s.value = settings[id]
          s.disabled = !!group.display.disabled?.(id, settings)
        }
        demo.replaceChildren()
        def?.preview?.(demo, cache.get(m.id) ?? prefs.read(m.id), live)
        demo.hidden = !demo.childElementCount
      }
      refresh()
    }
    if (frequent.length)
      nav.set(
        'quick',
        btn(tabs, '常用', () => select()),
      )
    const priority = [
      'space',
      'writing',
      'reading',
      'highlight',
      'vocabulary',
      'recall',
      'ink',
      'workspace',
      'markdown',
      'relations',
    ]
    const rank = (id) => (priority.includes(id) ? priority.indexOf(id) : priority.length)
    groups.sort((a, b) => rank(a.id) - rank(b.id) || a.display.order - b.display.order)
    for (const m of groups) {
      const button = btn(tabs, m.display.label, () => select(m))
      button.dataset.group = m.id
      nav.set(m.id, button)
    }
    const first = groups.find((m) => m.id === initial)
    if (first || frequent.length) select(first)
    else if (groups[0]) select(groups[0])
    else el('small', content, 'display-tip', '请先在功能开关里启用需要的模块。')
    btn(root, '功能开关与备份 ›', options, '管理启用的模块', 'display-link')
  }
  return { ...prefs, open }
}
