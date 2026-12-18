import { el, btn } from './dom.js'

// Keep a guarded editor mounted while it writes. If a second panel was requested
// in the same click, give it its own cleanup scope and show it only on success.
export function panels(pane, clearMenu) {
  let current, queued
  function dispose(frame) {
    if (!frame) return
    for (const cleanup of frame.cleanups) cleanup()
    frame.root.remove()
  }
  function finish(frame, ok) {
    if (frame !== current) return ok
    if (ok) {
      dispose(current)
      current = queued
      queued = null
      pane.hidden = !current
      if (current) {
        current.root.hidden = false
        pane.scrollTop = 0
        current.root
          .querySelector('input[type=search], [contenteditable=true]')
          ?.focus({ preventScroll: true })
      }
    } else {
      dispose(queued)
      queued = null
      frame.pending = null
    }
    return ok
  }
  function dismiss(reason = 'close') {
    const frame = current
    if (!frame) return true
    if (!frame.guard) return finish(frame, true)
    if (!frame.pending) frame.keep = reason === 'outside' && frame.keepOpen()
    else if (reason !== 'outside') frame.keep = false
    if (!frame.pending)
      frame.pending = Promise.resolve()
        .then(frame.guard)
        .then(
          (ok) => finish(frame, ok && !frame.keep),
          (error) => {
            pane.getRootNode().dispatchEvent(new CustomEvent('margin-error', { detail: error }))
            return finish(frame, false)
          },
        )
    return frame.pending
  }
  function close() {
    clearMenu()
    return dismiss()
  }
  function panel(title, fn) {
    if (current) dismiss()
    dispose(queued)
    const root = el('div', pane, 'panel-page')
    const frame = { root, cleanups: new Set() }
    if (current) {
      queued = frame
      root.hidden = true
    } else current = frame
    pane.hidden = false
    if (current === frame) pane.scrollTop = 0
    const row = el('div', root, 'row')
    el('strong', row, '', title)
    btn(row, '关闭', close)
    const area = el('div', root)
    if (fn) {
      frame.refresh = () => {
        area.replaceChildren()
        fn(area)
      }
      frame.refresh()
    }
    return area
  }
  return {
    onDismiss: (fn) => (queued || current).cleanups.add(fn),
    guard(fn, keepOpen) {
      const frame = queued || current
      frame.guard = fn
      frame.keepOpen = keepOpen
      // Explicit save, confirmed discard and delete apply only to their owner.
      return () => finish(frame, true)
    },
    guarded: () => !!current?.guard,
    panel,
    close,
    dismiss,
    refresh: () => current?.refresh?.(),
  }
}
