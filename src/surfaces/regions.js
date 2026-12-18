import { clamp } from './dom.js'

// Coordinates live in CSS pixels from the paragraph or an inserted region.
// The horizontal fraction and original span let drawings scale uniformly.
export function regionGeometry(layer, rect, width) {
  const scale = layer.span ? Math.min(1, rect.width / layer.span) : 1
  const w = Math.max(1, Math.min(rect.width, width * scale))
  return {
    width: w,
    x: clamp(rect.left + layer.x * rect.width, rect.left, rect.left + rect.width - w),
    y: rect.top + layer.y * scale,
  }
}
export function inRegion(id, rect, x, y, width, manual, scale = false) {
  const w = clamp(width, 60, Math.max(60, rect.width))
  return {
    width: w,
    manual,
    compact: null,
    dx: 0,
    dy: 0,
    layer: {
      id,
      x: clamp((x - rect.left) / Math.max(1, rect.width), 0, 1),
      y: id ? Math.max(0, y - rect.top) : y - rect.top,
      span: scale ? rect.width : 0,
    },
  }
}
export function stackRegion(items, start, height, auto, gap = 34) {
  let y = start
  if (auto)
    for (const [a, b] of items.slice().sort((a, b) => a[0] - b[0])) {
      if (y + height + gap > a && b + gap > y) y = b + gap
    }
  items.push([y, y + height])
  return y
}
