import { stackRegion } from './regions.js'

// A single set of occupied intervals per layout pass. Explicit lanes never
// migrate their cards across the reader when a previous item grows.
export function marginLayout(bounds) {
  const used = { left: [], right: [] }
  const overlaps = (side, y, h) => used[side].some(([a, b]) => a < y + h + 10 && b > y - 10)
  return (requested, y, width, height, manual, avoidOverlap = false) => {
    let side = requested
    const other = side === 'left' ? 'right' : 'left'
    if (
      !bounds.workspace &&
      !manual &&
      overlaps(side, y, height) &&
      bounds[other + 'Space'] >= width &&
      !overlaps(other, y, height)
    )
      side = other
    // Independent notes created while collapsed can share the exact same origin.
    // Separate them when shown together without persisting the displacement.
    return { side, y: stackRegion(used[side], y, height, !manual || avoidOverlap, 10) }
  }
}
