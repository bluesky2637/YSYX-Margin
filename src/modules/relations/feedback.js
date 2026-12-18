import { el } from '../../surfaces/dom.js'
const NAME = 'margin-related-source'
export function feedback(c, neighbours) {
  const sheet = el(
    'style',
    document.head,
    '',
    '::highlight(' + NAME + '){background-color:#b2e9d5;color:#09382b}',
  )
  let active,
    frame,
    painted = []
  function clear() {
    active = null
    CSS.highlights?.delete(NAME)
    for (const node of painted) node.classList.remove('rel-matched')
    painted = []
  }
  function show(id) {
    if (active === id) return
    clear()
    if (!id) return
    active = id
    const ranges = []
    for (const n of neighbours(id)) {
      if (!c.enabled(n.kind)) continue
      const node = c.surface(n.id)
      if (node) {
        node.classList.add('rel-matched')
        painted.push(node)
      }
      if (n.anchor.type === 'range') {
        const r = c.range(n.anchor)
        if (r) ranges.push(r)
      }
    }
    if (ranges.length && CSS.highlights && window.Highlight) {
      const marker = new Highlight(...ranges)
      marker.priority = 6
      CSS.highlights.set(NAME, marker)
    }
  }
  function move(e) {
    cancelAnimationFrame(frame)
    if (e.buttons || e.pointerType === 'touch' || c.busy() || c.hidden() || !c.active())
      return clear()
    const card = e.currentTarget === c.ui ? e.target.closest?.('.card[data-id]') : null
    frame = requestAnimationFrame(() => {
      const prefs = c.display()
      if (prefs.hover !== 'yes' || prefs.mode === 'off') return clear()
      if (card) return show(card.dataset.id)
      if (
        e.target === c.ui.host ||
        e.target?.getRootNode?.() === c.ui ||
        !window.getSelection()?.isCollapsed
      )
        return clear()
      show(c.use('selection.hit')?.(e)?.id)
    })
  }
  c.scope.on(document, 'pointermove', move, true)
  c.scope.on(c.ui, 'pointermove', move, true)
  c.scope.on(window, 'blur', clear)
  c.scope.on(window, 'scroll', clear, true)
  c.scope.on(document, 'pointerleave', clear)
  c.scope.add(() => {
    cancelAnimationFrame(frame)
    clear()
    sheet.remove()
  })
  return { clear }
}
