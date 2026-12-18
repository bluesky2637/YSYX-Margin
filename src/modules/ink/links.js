import { containsPoint } from '../../surfaces/hit.js'
import { rule } from '../../data/mark-style.js'
import { el } from '../../surfaces/dom.js'
// A quote is independent of where the drawing is placed. No extra record on cancel.
export function sketchLinks(c, start) {
  const name = 'margin-sketch-quote'
  const enabled = c.enabled('highlight') && !!window.Highlight && !!CSS.highlights
  const valid = (n) =>
    n.kind === 'ink' && n.page === location.pathname && !n.deletedAt && n.schemaVersion === 1
  const locate = (n) => {
    const a = n.extensions.quote
    if (!enabled || a?.type !== 'range' || !a.end || !a.exact) return null
    try {
      return c.range(a)
    } catch {
      return null
    }
  }
  let quotes = []
  const hit = (e) => !!quotes.find(({ range }) => containsPoint(range, e))
  if (enabled) {
    const style = el('style', document.head)
    c.scope.add(() => {
      style.remove()
      CSS.highlights.delete(name)
    })
    c.refresh(() => {
      const css = '::highlight(' + name + '){' + rule(c.display()) + '}'
      if (style.textContent !== css) style.textContent = css
      quotes = []
      const lines = new Highlight()
      if (!c.hidden())
        for (const n of c.data().filter(valid)) {
          const range = locate(n)
          if (range) {
            quotes.push({ n, range })
            lines.add(range)
          }
        }
      lines.priority = 5
      if (quotes.length) CSS.highlights.set(name, lines)
      else CSS.highlights.delete(name)
    })
    function toggle(e) {
      if (e.target.closest?.('a,button,input,textarea,[contenteditable]')) return false
      const found = quotes.filter(({ range }) => containsPoint(range, e))
      if (!found.length) return false
      const hidden = found.find(({ n }) => c.surface(n.id)?.hidden)
      if (hidden) {
        c.jump(hidden.n.id)
        return true
      }
      const collapsed = !found.some(
        ({ n }) =>
          n.layout.collapsed || c.use('regions')?.record(n.layout.layer?.id)?.layout.collapsed,
      )
      Promise.all(found.map(({ n }) => c.setFold(n.id, collapsed)))
        .then(() => {
          if (!collapsed) {
            const rect = c.surface(found[0].n.id)?.getBoundingClientRect()
            if (!rect || rect.top > innerHeight - 25 || rect.bottom < 15) c.jump(found[0].n.id)
          }
        })
        .catch((err) => c.say(err.message))
      return true
    }
    c.provide('sketch.hit', hit)
    c.onSelection({
      label: '手绘',
      title: '将手绘挂在这段原文上',
      order: 30,
      matches: () => true,
      invoke: start,
      hit: toggle,
      choice: (e) => (hit(e) ? { label: '展开 / 收起手绘', run: () => toggle(e) } : null),
    })
  }
  return { parked: (n) => !!locate(n) }
}
