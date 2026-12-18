// Translate document lanes into the coordinates used by the existing margin cards.
export function regionBounds(plan, scroll) {
  const l = plan.start - scroll,
    right = plan.end - scroll
  return {
    l,
    right,
    min: l - plan.left,
    w: right + plan.right,
    leftSpace: Math.max(0, plan.left - 26),
    rightSpace: Math.max(0, plan.right - 26),
    workspace: true,
  }
}
export function sideAt(g, x) {
  if (x >= g.min && x < g.l && g.leftSpace > 0) return 'left'
  if (x > g.right && x <= g.w && g.rightSpace > 0) return 'right'
}
export function viewOffset(plan, width, side) {
  if (!plan.pan) return 0
  if (side === 'left') return Math.max(0, plan.start - plan.left)
  if (side === 'right') return plan.total - width
  return Math.min(plan.total - width, Math.max(0, plan.start - (width - plan.content) / 2))
}
