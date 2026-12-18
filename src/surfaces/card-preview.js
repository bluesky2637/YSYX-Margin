// A peek is local to this tab. Keep the record (including its revision, layout
// and undo history) untouched until the user explicitly pins the note.
export function cardPreview({ finish, paint, relayout }) {
  let current,
    ticket = 0
  function cancel() {
    ticket++
  }
  function forget(r) {
    if (r !== current) return
    cancel()
    current = undefined
    delete r.previewHeight
  }
  async function show(next) {
    const request = ++ticket
    if (next === current) return true
    if (!(await finish()) || request !== ticket) return false
    if (next && (!next.box.isConnected || next.suppressed || !next.n.layout.collapsed)) return false
    const previous = current
    if (previous) {
      forget(previous)
      paint(previous)
    }
    if (next) {
      current = next
      next.previewHeight = next.box.getBoundingClientRect().height
      paint(next)
    }
    relayout()
    return true
  }
  return {
    show,
    forget,
    dismiss: () => show(),
    // Re-entering the card while an image or an edit is being saved cancels
    // a pending dismissal. A failed save also leaves the editor mounted.
    interact(target) {
      if (current?.box.contains(target)) cancel()
    },
    contains: (target) => !!current?.box.contains(target),
    active: () => !!current,
  }
}
