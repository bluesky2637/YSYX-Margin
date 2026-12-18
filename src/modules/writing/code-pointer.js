import { Plugin } from '@tiptap/pm/state'

// Chromium can resolve an empty preformatted row to the position *after*
// its newline. Fix the coordinate lookup before PM anchors a selection,
// so clicks, Shift-click and dragging use the same position.
export function codePointer() {
  const starts = new WeakMap()
  return new Plugin({
    view(view) {
      const original = view.posAtCoords
      function locate(coords) {
        const hit = original.call(view, coords)
        if (!hit || hit.inside < 0) return hit
        const node = view.state.doc.nodeAt(hit.inside)
        if (node?.type.name !== 'codeBlock') return hit
        const code = view.nodeDOM(hit.inside)?.querySelector('pre > code')
        if (!code) return hit
        const box = code.getBoundingClientRect()
        if (coords.top < box.top || coords.top >= box.bottom) return hit
        const pre = code.parentElement.getBoundingClientRect()
        if (coords.left < pre.left || coords.left >= pre.right) return hit

        // Code blocks use white-space: pre. Derive row height from the
        // rendered box to include zoom and fractional line heights.
        let rows = starts.get(node)
        if (!rows) {
          const text = node.textContent
          rows = [0]
          for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) rows.push(i + 1)
          starts.set(node, rows)
        }
        const row = Math.floor(((coords.top - box.top) * rows.length) / box.height)
        const start = rows[row]
        const end = row + 1 < rows.length ? rows[row + 1] - 1 : node.content.size
        if (start !== end && coords.left >= box.left && coords.left < box.right) return hit
        const offset = coords.left >= box.right ? end : start
        return { ...hit, pos: hit.inside + 1 + offset, affinity: 1 }
      }
      view.posAtCoords = locate
      return {
        destroy() {
          if (view.posAtCoords === locate) view.posAtCoords = original
        },
      }
    },
  })
}
