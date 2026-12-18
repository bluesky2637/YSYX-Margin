export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export function el(tag, parent, cls = '', text = '') {
  const b = document.createElement(tag)
  b.className = cls
  b.textContent = text
  parent.append(b)
  return b
}
export function svg(parent, tag = 'svg') {
  const b = document.createElementNS('http://www.w3.org/2000/svg', tag)
  parent.append(b)
  return b
}
export function btn(parent, label, fn, tip = label, cls = '') {
  const b = el('button', parent, cls, label)
  b.title = tip
  b.type = 'button'
  b.onclick = (e) => {
    e.stopPropagation()
    Promise.resolve()
      .then(() => fn(e))
      .catch((err) => {
        parent.getRootNode().dispatchEvent(new CustomEvent('margin-error', { detail: err }))
        console.error(err)
      })
  }
  return b
}
export function typing(t) {
  return t?.isContentEditable || t?.matches?.('input,textarea,select')
}
export function select(parent, list, value, fn) {
  const s = el('select', parent)
  for (const [v, l] of list) {
    const o = el('option', s, '', l)
    o.value = v
    o.selected = v === value
  }
  s.onchange = () => fn(s.value)
  return s
}

// A navigation can destroy the editing context before the storage reply arrives.
export function protectUnsaved(changed, flush) {
  function beforeUnload(event) {
    if (!changed()) return
    flush?.()
    event.preventDefault()
    event.returnValue = true
  }
  window.addEventListener('beforeunload', beforeUnload)
  return () => window.removeEventListener('beforeunload', beforeUnload)
}

export function saveShortcut(event) {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    !event.altKey &&
    event.key.toLowerCase() === 's'
  )
}
