import { clamp } from '../../surfaces/dom.js'
import { limits } from './ViewportAdapter.js'

export function resizeController(handle, side, { read, preview, commit, restore, allowed }) {
  const dir = side === 'left' ? 1 : -1
  handle.setAttribute('role', 'separator')
  handle.tabIndex = 0
  handle.setAttribute('aria-orientation', 'vertical')
  handle.setAttribute('aria-valuemin', String(limits.min))
  handle.setAttribute('aria-valuemax', String(limits.max))
  const bounded = (x) => clamp(Math.round(x), limits.min, limits.max)
  let active, lastTap
  handle.onpointerdown = (e) => {
    if (active || e.button !== 0 || !allowed()) return
    e.preventDefault()
    handle.setPointerCapture(e.pointerId)
    active = { id: e.pointerId, x: e.clientX, width: read(), dragging: false }
    handle.classList.add('dragging')
  }
  handle.onpointermove = (e) => {
    if (!active || active.id !== e.pointerId) return
    const dx = e.clientX - active.x
    if (!active.dragging && Math.abs(dx) < 4) return
    active.dragging = true
    active.next = bounded(active.width + dir * dx)
    preview(active.next)
  }
  handle.onpointerup =
    handle.onlostpointercapture =
    handle.onpointercancel =
      (e) => {
        if (!active || active.id !== e.pointerId) return
        const gesture = active
        active = null
        handle.classList.remove('dragging')
        preview(null)
        if (e.type !== 'pointerup') return
        if (gesture.dragging) {
          lastTap = null
          if (gesture.next !== gesture.width) commit(gesture.next)
        } else if (e.pointerType !== 'mouse') {
          if (lastTap && e.timeStamp - lastTap < 400) {
            restore()
            lastTap = null
          } else lastTap = e.timeStamp
        }
      }
  handle.ondblclick = (e) => {
    e.preventDefault()
    if (
      allowed() &&
      (!e.pointerType || e.pointerType === 'mouse') &&
      !e.sourceCapabilities?.firesTouchEvents
    )
      restore()
  }
  handle.onkeydown = (e) => {
    if (!allowed()) return
    if (e.key === 'Home' || e.key === 'Enter') restore()
    else if (['ArrowLeft', 'ArrowRight'].includes(e.key))
      commit(bounded(read() + dir * (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 64 : 16)))
    else return
    e.preventDefault()
    e.stopPropagation()
  }
}
