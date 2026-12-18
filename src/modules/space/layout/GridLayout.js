import { gap, plan, gutter, canSplit } from './Geometry.js'
export function GridLayout(requested, fill = false) {
  function columns(span) {
    return requested === 2 && canSplit(span) ? 2 : 1
  }
  function cell(span) {
    return (span + gutter) / columns(span) - gutter
  }
  return {
    fixed: true,
    width: (span, preferred) => (fill ? cell(span) : Math.min(cell(span), preferred)),
    arrange(items, span) {
      const count = columns(span)
      const ordered = [...items].sort((a, b) => a.y - b.y || a.x - b.x)
      let y = 0
      const boxes = []
      for (let i = 0; i < ordered.length; i += count) {
        const row = ordered.slice(i, i + count)
        row.forEach((b, j) => boxes.push({ ...b, x: j * (cell(span) + gutter), y }))
        y += Math.max(...row.map((b) => b.height)) + gap
      }
      return plan(boxes)
    },
  }
}
