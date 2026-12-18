import { LocalLayout } from './LocalLayout.js'
import { FreeLayout } from './FreeLayout.js'
import { FlowLayout } from './FlowLayout.js'
import { GridLayout } from './GridLayout.js'

const strategies = new Map([
  ['free', FreeLayout],
  ['flow', FlowLayout],
  ['local', LocalLayout],
  ['column', GridLayout(1)],
  ['stack', GridLayout(1, true)],
  ['grid', GridLayout(2)],
])
export const labels = {
  free: '自由摆放',
  flow: '整体腾位',
  local: '局部避让',
  column: '单列整理',
  stack: '单列铺满',
  grid: '双列整理',
}
export function layoutMode(layout, fallback) {
  if (strategies.get(layout.grid)?.fixed) return layout.grid
  const choices = ['free', 'flow', 'local']
  return choices.includes(layout.arrangement)
    ? layout.arrangement
    : choices.includes(fallback)
      ? fallback
      : 'flow'
}
export function chooseLayout(layout, mode) {
  if (mode === 'restore') return { ...layout, grid: null }
  if (strategies.get(mode)?.fixed) return { ...layout, grid: mode }
  return { ...layout, grid: null, arrangement: mode === 'default' ? null : mode }
}

export function LayoutManager(mode) {
  const strategy = strategies.get(mode) || FlowLayout
  let cuts = []
  return {
    fixed: !!strategy.fixed,
    width: (span, preferred) => strategy.width?.(span, preferred) ?? preferred,
    arrange(items, span) {
      const result = strategy.arrange(items, span)
      cuts = result.cuts
      return result
    },
    reference: (layer, height) => strategy.reference?.(layer, height) ?? layer,
    project: (y) => strategy.project?.(cuts, y) ?? { y },
  }
}
