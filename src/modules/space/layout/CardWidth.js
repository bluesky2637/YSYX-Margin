import { sideWidth } from './Geometry.js'

// Ratios belong to the region. Keep the card's own pixel width as its fallback.
const modes = new Map([
  ['full', ['铺满留白', (span) => span]],
  ['wide', ['75%', (span) => span * 0.75]],
  ['half', ['半宽', sideWidth]],
])
export const choices = {
  ...Object.fromEntries([...modes].map(([key, [label]]) => [key, label])),
  original: '原始宽度',
}
export const defaultWidth = { label: '新卡默认宽度', initial: 'full', choices }
export const widthFields = (modules) =>
  Object.fromEntries(
    modules
      .filter((m) => m.paperWidthLabel)
      .map((m) => [
        'width_' + m.id,
        {
          label: m.paperWidthLabel + '宽度',
          initial: 'inherit',
          choices: { inherit: '跟随默认', ...choices },
        },
      ]),
  )

export function widthFor(mode, span, preferred) {
  return modes.get(mode)?.[1](span) ?? preferred
}
export function withWidth(layout, mode) {
  const layer = { ...layout.layer }
  if (modes.has(mode)) layer.widthMode = mode
  else delete layer.widthMode
  return { ...layout, layer }
}
export function initialWidth(where, prefs, kind) {
  if (where.layout.layer.span) return where
  const override = prefs['width_' + kind]
  const mode = modes.has(override) || override === 'original' ? override : prefs.defaultWidth
  return modes.has(mode) ? { ...where, layout: withWidth(where.layout, mode) } : where
}
