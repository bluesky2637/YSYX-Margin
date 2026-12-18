import { gap, canSplit, sideWidth, sideX } from './Geometry.js'

// A pair is one reversible parent edit. A move/resize gives that member a
// new placement token, so a saved pair can never pull it back on refresh.
function member(n) {
  return { id: n.id, token: n.layout.layer?.token ?? null }
}
export function pairSlots(groups, records) {
  const map = new Map()
  if (!Array.isArray(groups)) return map
  for (const group of groups) {
    if (!Number.isFinite(group?.y) || group.y < 0 || !Array.isArray(group.members)) continue
    for (const [side, m] of group.members.slice(0, 2).entries()) {
      const n = records.get(m?.id)
      if (n && member(n).token === m.token) map.set(n.id, { side, y: group.y, inset: group.inset })
    }
  }
  return map
}

export function pairLayout(layout, chosen, boxes, project, span) {
  const ids = chosen.map((n) => n.id)
  const group = ids.map((id) => boxes.find((b) => b.id === id))
  if (!group[0] || !group[1] || ids[0] === ids[1]) throw Error('请选择两张仍在这块留白里的卡片')
  let y = Math.min(...group.map((b) => b.y))
  const heights = group.map((b) => b.height * Math.max(1, sideWidth(span) / Math.max(1, b.width)))
  const h = canSplit(span) ? Math.max(...heights) : heights[0] + heights[1] + gap
  for (const b of boxes.filter((b) => !ids.includes(b.id)).sort((a, b) => a.y - b.y)) {
    if (b.y + b.height + gap > y && b.y < y + h + gap) y = b.y + b.height + gap
  }
  const pairs = (Array.isArray(layout.pairs) ? layout.pairs : []).filter(
    (g) => Array.isArray(g?.members) && !g.members.some((m) => ids.includes(m?.id)),
  )
  pairs.push({ ...project(y), members: chosen.map(member) })
  return { ...layout, pairs }
}

export function pairBoxes(items, slots, span) {
  const result = items.map((b) => {
    const slot = slots.get(b.id)
    const side = slot?.side ?? b.side
    if (side !== 0 && side !== 1) return b
    return {
      ...b,
      x: sideX(span, side),
      y: slot?.y ?? b.y,
      inset: slot ? slot.inset : b.inset,
      auto: false,
      side,
    }
  })
  return result
}

// Apply after the expansion policy, so a tall card's height is counted once.
// Never rewrite wide coordinates or move hand-positioned annotations.
export function narrowStack(items, result, span) {
  if (canSplit(span)) return result
  const { positions } = result
  const stack = items.filter((b) => b.placed || b.side === 0 || b.side === 1)
  stack.sort(
    (a, b) => positions.get(a.id).y - positions.get(b.id).y || (a.side ?? 2) - (b.side ?? 2),
  )
  let end = 0
  for (const b of stack) {
    const at = positions.get(b.id)
    at.y = Math.max(end, at.y)
    result.bottom = Math.max(result.bottom, at.y + b.height)
    end = at.y + b.height + gap
  }
  return result
}
