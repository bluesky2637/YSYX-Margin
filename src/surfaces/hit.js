// Client rectangles are separate on wrapped lines. A bounding box would fill gaps.
export function containsPoint(range, { clientX: x, clientY: y }) {
  for (const r of range.getClientRects()) {
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true
  }
  return false
}
