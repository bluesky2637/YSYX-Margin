import { stackRegion } from '../../../surfaces/regions.js'

// All coordinates in this folder are local CSS pixels. No DOM or record writes.
export const rowTolerance = 24
export const gap = 46

export function plan(boxes, cuts = []) {
  const positions = new Map()
  let bottom = 0
  for (const { id, x, y, height } of boxes) {
    positions.set(id, { x, y })
    bottom = Math.max(bottom, y + height)
  }
  return { positions, bottom, cuts }
}

// Invert inserted bands for a drag, paste or pen gesture. A point inside a
// band retains its offset from the top of that band instead of jumping twice.
export function toLocalY(cuts, screenY) {
  let y = Math.max(0, screenY)
  for (const { at, by } of cuts) {
    if (y < at) break
    if (y < at + by) return { y: at, inset: y - at }
    y -= by
  }
  return { y }
}

export function toDisplayY(cuts, y, inset) {
  let result = y
  for (const { at, by } of cuts) {
    if (y < at) break
    if (y === at && Number.isFinite(inset)) return result + Math.min(by, Math.max(0, inset))
    result += by
  }
  return result
}

export const gutter = 18
export const canSplit = (span) => span >= 538
export const sideWidth = (span) => (canSplit(span) ? (span - gutter) / 2 : span)
export const sideX = (span, side) => (side === 1 && canSplit(span) ? sideWidth(span) + gutter : 0)

// Preserve explicit positions. Automatic additions use the existing vacant-slot rule.
export function baseBoxes(items, footprint = (b) => b.height) {
  const used = []
  return items.map((item) => ({
    ...item,
    y: stackRegion(used, item.y, footprint(item), item.auto),
  }))
}

export function footprint(item) {
  if (item.collapsed || !Number.isFinite(item.rest) || item.rest <= 0) return item.height
  return Math.min(item.height, item.rest)
}

export function reference(layer, height) {
  const rest = Number.isFinite(layer.rest) && layer.rest > 0 ? layer.rest : height
  return rest > 0 ? { ...layer, rest } : layer
}
