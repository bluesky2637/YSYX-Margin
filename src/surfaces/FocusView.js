import { btn, el } from './dom.js'

// Borrow the live body so editing, syntax highlighting, completion and save all
// go through their existing handlers. Keep a fixed-size placeholder on the page.
export function FocusView({ ui, finish, relayout }) {
  let current
  function restore(r) {
    if (!current || current.r !== r) return
    const { dialog, marker, left, top } = current
    current = null
    marker.replaceWith(r.body)
    r.focused = false
    r.box.style.removeProperty('height')
    dialog.close()
    dialog.remove()
    r.body.querySelector('[data-viewport]')?.scrollTo({ left, top, behavior: 'instant' })
    relayout()
  }
  async function open(r, label) {
    if (
      current ||
      !(await finish()) ||
      current ||
      !r.box.isConnected ||
      r.box.hidden ||
      r.n.layout.collapsed
    )
      return
    const viewport = r.body.querySelector('[data-viewport]')
    if (!viewport) return
    const marker = document.createComment('card-content')
    const dialog = el('dialog', ui, 'focus-window')
    dialog.setAttribute('aria-label', '放大阅读')
    const head = el('div', dialog, 'focus-head')
    el('strong', head, '', label.slice(0, 70))
    const error = el('span', head, 'warn')
    const exit = async () => {
      if (await finish()) restore(r)
      else error.textContent = '尚未保存，请重试'
    }
    btn(head, '返回原位', exit, '保存并返回 · Esc', 'primary')
    // The outer click-away handler would finish editing on pointerdown,
    // moving the centered header before its Return click can be delivered.
    dialog.onpointerdown = (e) => e.stopPropagation()
    dialog.oncancel = (event) => {
      event.preventDefault()
      exit()
    }
    dialog.onkeydown = (e) => {
      e.stopPropagation()
      if (e.key === 'Escape' && !e.defaultPrevented && !e.isComposing) {
        e.preventDefault()
        exit()
      }
    }
    current = { dialog, marker, r, left: viewport.scrollLeft, top: viewport.scrollTop }
    r.box.style.height = r.box.getBoundingClientRect().height + 'px'
    r.focused = true
    r.body.replaceWith(marker)
    dialog.append(r.body)
    try {
      dialog.showModal()
      viewport.scrollTo({ left: current.left, top: current.top, behavior: 'instant' })
    } catch (err) {
      restore(r)
      throw err
    }
  }
  return { open, restore }
}
