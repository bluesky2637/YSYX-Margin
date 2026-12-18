import { widthFor } from './CardWidth.js'
import { gap, canSplit, sideWidth, gutter } from './Geometry.js'

const right = (b) => b.x + b.width
const bottom = (b) => b.y + b.height
const lastY = (boxes) => Math.max(0, ...boxes.map((b) => bottom(b) + gap))

// Look for a vertical strip which remains clear below the new card.
// Its height may not yet be known (async image decode, editing, etc.).
function vacancy(boxes, span, preferred, shrink, start) {
  const byX = [...boxes].sort((a, b) => a.x - b.x)
  const levels = [
    ...new Set([start, ...boxes.map((b) => bottom(b) + gap).filter((y) => y > start)]),
  ].sort((a, b) => a - b)
  const minimum = shrink ? Math.min(220, preferred) : preferred
  for (const y of levels) {
    let x = 0,
      best
    function consider(end) {
      const width = Math.min(preferred, end - x)
      if (width >= minimum && (!best || width > best.width)) best = { x, y, width }
    }
    for (const b of byX) {
      if (bottom(b) + gap <= y) continue
      consider(b.x - gutter)
      x = Math.max(x, right(b) + gutter)
    }
    consider(span)
    if (best) return best
  }
  return { x: 0, y: Math.max(start, lastY(boxes)), width: preferred }
}

// One-time insertion policy. No lookup of preferences during subsequent layout.
export function placement(boxes, span, preferred, { search, scale, packing }, start = 0) {
  const width = Math.min(span, preferred)
  const full = { x: 0, y: Math.max(start, lastY(boxes)), width }
  if (packing === 'column') return full
  if (packing === 'two') {
    if (!canSplit(span)) return { ...full, width: span }
    const half = sideWidth(span)
    const previous = boxes.filter((b) => b.side === 0 && b.y >= start).sort((a, b) => b.y - a.y)
    const available = previous.find(
      (b) => !boxes.some((o) => o !== b && right(o) > half + 1 && bottom(o) + gap > b.y),
    )
    if (available) return { side: 1, x: half + gutter, y: available.y, width: half }
    return { side: 0, x: 0, y: full.y, width: half }
  }
  return search === 'yes' ? vacancy(boxes, span, width, scale === 'yes', start) : full
}

export function newPlacement(where, prefs, boxes, span, project) {
  const { layout } = where
  const layer = layout.layer
  // Pointer placement and ink coordinates take priority over auto layout.
  if (layer.span) return where
  const fit = prefs.scale === 'yes'
  if (layout.manual)
    return fit ? { ...where, layout: { ...layout, layer: { ...layer, fit } } } : where
  const width = widthFor(layer.widthMode, span, layout.width)
  // An explicit ratio must not be shrunk into a spare strip next to another card.
  const at = placement(
    boxes,
    span,
    width,
    layer.widthMode ? { ...prefs, scale: 'no' } : prefs,
    layer.y,
  )
  return {
    ...where,
    layout: {
      ...layout,
      width: layer.widthMode ? layout.width : Math.max(60, at.width),
      layer: {
        ...layer,
        ...project(at.y),
        x: at.x / span,
        placed: true,
        fit,
        side: at.side ?? null,
      },
    },
  }
}
