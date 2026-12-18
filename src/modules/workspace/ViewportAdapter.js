import { clamp } from '../../surfaces/dom.js'

export const sides = ['left', 'right']
export const limits = { min: 240, max: 1080 }
export const modes = {
  original: '原始布局',
  left: '左侧留白',
  right: '右侧留白',
  both: '双侧留白',
  focus: '专注阅读',
}
export const available = (mode, side) => mode === 'both' || mode === side
export const opposite = (side) => (side === 'left' ? 'right' : 'left')

// Document coordinates. A narrow window pans across the same sheet as the article.
// A protocol for fitting the page must never write to the user's preferred sizes.
export function viewport({ width, height, mode, compact, closed, preferred, widths }) {
  if (mode === 'original') return null
  const eligible = sides.filter((s) => available(mode, s) && !closed[s])
  const floor = Math.max(240, Math.min(560, width - 40))
  const narrow = compact !== 'pan' && (width < height || width < floor + 2 * limits.min)
  const single = eligible.length === 2 && narrow
  const opened = single ? [preferred] : eligible
  const dual = opened.length === 2
  const gutter = dual ? 0 : opened.length ? 20 : 40
  const room = width - floor - gutter
  const auto =
    mode === 'both' && !narrow
      ? Math.max(
          limits.min,
          Math.min(Math.floor((width - floor) / 2), Math.max(350, Math.floor((width - 760) / 2))),
        )
      : room >= limits.min
        ? Math.min(room, Math.max(390, (width - 720) * 0.75))
        : Math.min(350, width * 0.8)
  const size = (side) =>
    opened.includes(side) ? clamp(Math.round(widths[side] || auto), limits.min, limits.max) : 0
  const left = size('left'),
    right = size('right')
  const content = Math.max(floor, Math.min(840, width - left - right - gutter))
  const total = Math.max(width, left + right + content + gutter)
  const spare = total - left - right - content
  const start = left + (dual || !opened.length ? Math.floor(spare / 2) : right ? spare : 0)
  return {
    width,
    left,
    right,
    start,
    end: start + content,
    content,
    total,
    single,
    pan: total > width,
    opened,
  }
}
