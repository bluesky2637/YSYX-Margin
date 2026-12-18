import {
  baseBoxes,
  footprint,
  reference,
  plan,
  rowTolerance,
  toDisplayY,
  toLocalY,
} from './Geometry.js'

// The reference is captured once when a card opens or is resized. Rows below
// the source receive one translation. No iterative collision response.
export function flow(items) {
  const boxes = baseBoxes(items, footprint)
  const expanded = boxes.filter((b) => b.height > footprint(b)).sort((a, b) => a.y - b.y)
  const cuts = []
  for (const b of expanded) {
    const by = b.height - footprint(b)
    const last = cuts.at(-1)
    if (last && b.y < last.at) last.by = Math.max(last.by, by)
    else cuts.push({ at: b.y + rowTolerance, by })
  }
  return plan(
    boxes.map((b) => ({ ...b, y: toDisplayY(cuts, b.y, b.inset) })),
    cuts,
  )
}

export const FlowLayout = {
  arrange: flow,
  project: toLocalY,
  reference,
}
