import { el } from '../../surfaces/dom.js'
import { headerBottom } from '../../sites/ysyx/site.js'

// Only the spacer enters the article. All interactive DOM stays in the shadow root.
const inset = 12,
  toolClearance = 46
export function articleFrame(c, block, record) {
  const { ui, relayout } = c
  const slot = document.createElement('ysyx-space')
  slot.style.cssText = 'display:block;clear:both;width:100%;margin:0;padding:0;overflow-anchor:none'
  slot.style.height = (record.layout.collapsed ? 46 : record.payload.height) + 'px'
  slot.setAttribute('aria-hidden', 'true')
  block.after(slot)
  const frame = el('section', ui, 'paper')
  frame.dataset.id = record.id
  const bar = el('div', frame, 'paper-bar')
  const canvas = el('div', frame, 'paper-canvas')
  const sheet = el('div', frame, 'paper-writing')
  const tail = el('div', frame, 'paper-tail')
  let extent = 0,
    timer,
    reserve = 0
  const topInset = () => bar.offsetHeight + toolClearance
  const expandedHeight = (height) =>
    Math.max(
      height,
      bar.offsetHeight + canvas.offsetHeight + sheet.offsetHeight + tail.offsetHeight + 12,
    )
  const observer = new ResizeObserver(() => relayout())
  for (const part of [bar, sheet, tail]) observer.observe(part)
  function scrollToHeading() {
    if (!frame.isConnected) return
    const top = (c.use('workspace')?.headerBottom() ?? headerBottom()) + 18
    const y = frame.getBoundingClientRect().top
    if (y < top || y > innerHeight - 115) window.scrollBy({ top: y - top, behavior: 'instant' })
  }
  return {
    bar,
    frame,
    block,
    sheet,
    tail,
    expandedHeight,
    scrollToHeading,
    readingTop: () => slot.getBoundingClientRect().top,
    restoreReading(top) {
      if (!slot.isConnected) return
      const delta = slot.getBoundingClientRect().top - top
      if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: 'instant' })
    },
    reserveCanvas() {
      if (sheet.hidden) return
      reserve = canvas.offsetHeight + 264
      canvas.classList.add('canvas-open')
      canvas.style.height = reserve + 'px'
      relayout()
      requestAnimationFrame(() => {
        if (reserve) canvas.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      })
      return () => {
        reserve = 0
        canvas.classList.remove('canvas-open')
        relayout()
      }
    },
    attached: (anchor) => anchor === block && slot.isConnected,
    dispose() {
      clearTimeout(timer)
      observer.disconnect()
      frame.remove()
      slot.remove()
    },
    jump() {
      const box = frame.getBoundingClientRect()
      if (box.height < innerHeight * 0.7)
        frame.scrollIntoView({ block: 'center', behavior: 'instant' })
      else scrollToHeading()
      frame.classList.add('paper-focus')
      clearTimeout(timer)
      timer = setTimeout(() => frame.classList.remove('paper-focus'), 950)
    },
    bounds: () => slot.getBoundingClientRect(),
    begin(origin, b) {
      Object.assign(frame.style, {
        left: b.left - origin.left + 'px',
        top: b.top - origin.top + 4 + 'px',
        width: b.width + 'px',
        height: Math.max(0, b.height - 8) + 'px',
      })
      extent = 0
    },
    measure(bottom) {
      extent = Math.ceil(bottom + toolClearance + 16)
    },
    rect() {
      if (!slot.isConnected || frame.classList.contains('paper-folded')) return
      const b = frame.getBoundingClientRect()
      return {
        left: b.left + inset,
        top: b.top + topInset(),
        width: Math.max(1, b.width - 2 * inset),
        bottom: reserve ? canvas.getBoundingClientRect().bottom : b.bottom - tail.offsetHeight - 8,
      }
    },
    sizeCanvas({ payload }) {
      frame.classList.toggle('paper-filled', extent > 0)
      // Card coordinates remain relative to the bar. The writing surface
      // always follows the last card and never overlaps its handles.
      canvas.style.height = Math.max(reserve, extent || (payload.writing ? 0 : 92)) + 'px'
    },
    slotHeight: ({ layout, payload }) =>
      (layout.collapsed ? bar.offsetHeight + 10 : expandedHeight(payload.height)) + 'px',
    end(h) {
      if (slot.style.height !== h) {
        slot.style.height = h
        relayout()
      }
    },
  }
}
