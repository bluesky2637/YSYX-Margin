import { coversControls } from '../../surfaces/dock.js'
import { btn, el } from '../../surfaces/dom.js'
import { headerBottom } from '../../sites/ysyx/site.js'
import { paperCreators } from './toolbar.js'
import { paperCommands } from './commands.js'
import { titleOf } from './content.js'

// A reading offset belongs to a creation gesture, never to the stored page.
export function continuationStart(rect, top, height) {
  const safe = top + 74
  const center = safe + Math.max(0, height - safe - 80) * 0.36
  return Math.max(0, Math.round(Math.min(rect.bottom, center) - rect.top))
}

export function followToolbar(c, values) {
  let active,
    bar,
    pen,
    frame = 0,
    mode,
    compact
  const top = () => Math.ceil(c.use('workspace')?.headerBottom() ?? headerBottom()) + 7
  function clear() {
    bar?.remove()
    bar = active = pen = null
  }
  let writing
  function bind(region) {
    clear()
    active = region
    const { view, record } = region
    bar = el('div', c.ui, 'paper-follow')
    bar.setAttribute('role', 'group')
    bar.dataset.id = record.id
    const tools = el('div', bar, 'paper-quick')
    writing = !!record.payload.writing
    const actions = paperCommands(c, record.id, view.expandedHeight)
    if (writing) {
      region.writer.tools(tools)
    } else {
      pen = paperCreators(c, tools, record.id, view.rect, (b) =>
        continuationStart(b, top(), innerHeight),
      )
      btn(tools, '加高', () => actions.resize(160), '给这块留白加高', 'quick-grow')
    }
    btn(bar, '收起留白', region.navigation.fold, '保存并收起整块留白', 'fold-here')
    const toggle = btn(
      bar,
      '',
      () => {
        compact = !compact
        sync()
      },
      '',
      'quick-toggle',
    )
    function sync() {
      tools.hidden = compact
      toggle.textContent = compact ? '＋' : '›'
      toggle.title = compact ? '展开留白快捷栏' : '收起留白快捷栏'
      toggle.setAttribute('aria-label', toggle.title)
      toggle.setAttribute('aria-expanded', String(!compact))
    }
    sync()
  }
  function update() {
    frame = 0
    if (values().next().done) return clear()
    const next = c.display().follow
    if (next !== mode) {
      mode = next
      compact = mode === 'compact'
      clear()
    }
    if (mode === 'off' || c.hidden() || !c.active()) return clear()
    const y = top(),
      width = document.documentElement.clientWidth
    for (const region of values()) {
      if (region.record.layout.collapsed) continue
      const { bar: original, frame: paper } = region.view
      const box = paper.getBoundingClientRect()
      if (
        box.height < Math.min(520, innerHeight * 0.65) ||
        box.bottom < y + 56 ||
        box.top >= y ||
        original.getBoundingClientRect().bottom > y
      )
        continue
      const end = Math.min(width - 8, box.right - 8)
      const span = end - Math.max(8, box.left + 8)
      if (span < 52) continue
      if (active !== region || writing !== !!region.record.payload.writing) bind(region)
      if (pen) pen.disabled = region.layout.manager.fixed
      const name = titleOf(region.record.payload) || '正文留白'
      const label = '继续添加 · ' + name
      if (bar.getAttribute('aria-label') !== label) bar.setAttribute('aria-label', label)
      Object.assign(bar.style, { top: y + 'px', right: width - end + 'px', maxWidth: span + 'px' })
      // A code header, image handle or footer must remain clickable when it
      // reaches the sticky row. Visibility keeps the measurement stable.
      bar.style.visibility = coversControls(paper, bar.getBoundingClientRect()) ? 'hidden' : ''
      return
    }
    clear()
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  c.scope.on(window, 'scroll', schedule)
  c.scope.on(window, 'resize', schedule)
  c.scope.add(() => {
    cancelAnimationFrame(frame)
    clear()
  })
  return { schedule }
}
