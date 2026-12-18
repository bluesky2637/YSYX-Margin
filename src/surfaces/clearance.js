// Use the dock's fixed layout box, without the temporary translation applied
// during scrolling. The editor and the dock must agree on this resting place.
export function dockHome(dock) {
  if (!dock || !dock.offsetHeight) return null
  const { offsetTop: top, offsetLeft: left, offsetWidth: width, offsetHeight: height } = dock
  return { top, left, bottom: top + height, right: left + width, width, height }
}

export const overlaps = (a, b, gap = 0) =>
  a.left < b.right + gap &&
  a.right > b.left - gap &&
  a.top < b.bottom + gap &&
  a.bottom > b.top - gap

// Target the last line and its footer as a pair, without pulling the caret
// off the top when the keyboard is open or a tall canvas follows the cursor.
export function writingScroll(caret, footer, dock, top, bottom) {
  if (bottom <= top) return 0
  if (caret.top < top) return caret.top - top
  const shared = dock && footer.right > dock.left && footer.left < dock.right
  const edge = Math.min(bottom, shared ? dock.top : bottom) - 12
  const limit = Math.min(bottom - 96, edge - 14)
  if (limit <= top) return 0
  let by = caret.bottom - limit
  if (footer.bottom - caret.bottom <= Math.min(160, (edge - top) / 3))
    by = Math.max(by, footer.bottom - edge)
  return Math.max(0, Math.min(Math.ceil(by), Math.floor(caret.top - top)))
}

// First try a free interval in the same row, then the next clear band above.
// Always calculate from home, so a rerender cannot flip the toolbar back and forth.
export function dockOffset(home, boxes, minTop = 6) {
  const gap = 8
  let top = home.top
  while (top >= minTop) {
    const row = boxes.filter((b) => b.bottom + gap > top && b.top - gap < top + home.height)
    let left = home.left
    for (const b of row.sort((a, b) => b.left - a.left)) {
      if (left < b.right + gap && left + home.width > b.left - gap)
        left = Math.floor(b.left - gap - home.width)
    }
    if (left >= 6) return { x: left - home.left, y: top - home.top }
    if (!row.length) break
    top = Math.floor(Math.max(...row.map((b) => b.top)) - gap - home.height)
  }
  return { x: 0, y: 0 }
}
