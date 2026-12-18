import { baseBoxes, footprint, reference, gap, plan } from './Geometry.js'

const intersectsX = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width
const grows = (b) => b.height > footprint(b)

// Only items touched by the newly exposed part may move. Keep the rest fixed,
// including deliberate overlaps. A displaced card skips occupied rows.
export function local(items) {
  const boxes = baseBoxes(items, footprint).sort((a, b) => a.y - b.y)
  const changed = boxes.filter(grows)
  const moving = boxes.filter((b) =>
    changed.some(
      (a) =>
        a !== b && intersectsX(a, b) && b.y >= a.y + footprint(a) - 0.5 && b.y < a.y + a.height,
    ),
  )
  const fixed = boxes.filter((b) => !moving.includes(b))
  for (const b of moving) {
    for (const a of fixed.sort((u, v) => u.y - v.y)) {
      if (intersectsX(a, b) && b.y + b.height + gap > a.y && b.y < a.y + a.height + gap)
        b.y = a.y + a.height + gap
    }
    fixed.push(b)
  }
  return plan(boxes)
}

export const LocalLayout = { arrange: local, reference }
