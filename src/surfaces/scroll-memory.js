import { DB } from '../data/model.js'

// Reuse offsets across repaints, and keep them out of backup, revision and undo data.
// Only preview panes opt in. A caret in an editor manages its own scrolling.
export function scrollMemory(storage = chrome.storage.local) {
  const pending = new Map()
  let timer
  function flush() {
    clearTimeout(timer)
    if (!pending.size) return
    const offsets = Object.fromEntries(pending)
    pending.clear()
    storage.set(offsets).catch(() => {}) // Losing a reading position must not block a save.
  }
  window.addEventListener('pagehide', flush)
  return function track(node, id) {
    const key = DB + 'scroll:' + id
    let touched = false,
      restored
    node.addEventListener('scroll', () => {
      if (!node.clientHeight || node.closest('dialog')) return
      touched = true
      const offset = [node.scrollLeft, node.scrollTop]
      if (restored && restored.every((v, i) => v === offset[i])) {
        restored = null
        return
      }
      restored = null
      pending.set(key, offset)
      clearTimeout(timer)
      timer = setTimeout(flush, 100)
    })
    const read = pending.has(key)
      ? Promise.resolve(pending.get(key))
      : storage.get(key).then((v) => v[key])
    read
      .then((offset) => {
        if (!Array.isArray(offset) || offset.length !== 2 || !offset.every(Number.isFinite)) return
        if (touched || !node.isConnected || !node.clientHeight) return
        node.scrollTo({ left: offset[0], top: offset[1], behavior: 'instant' })
        restored = [node.scrollLeft, node.scrollTop]
      })
      .catch(() => {})
  }
}
