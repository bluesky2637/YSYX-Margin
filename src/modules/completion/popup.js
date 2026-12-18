import { autoUpdate, computePosition } from '@floating-ui/dom'
import { el, btn } from '../../surfaces/dom.js'

// Keep the menu out of ProseMirror's content and the measured toolbar.
// A manual popover escapes overflow clipping but stays in this editor's shadow tree.
export function completionPopup(editor) {
  let menu,
    current,
    stop,
    revision = 0,
    index = 0
  const id = 'suggest-' + crypto.randomUUID()

  function clear() {
    if (!menu) return
    revision++
    stop?.()
    stop = null
    menu.remove()
    menu = current = null
  }

  function select(i) {
    index = i
    const row = menu.children[index]
    Array.from(menu.children).forEach((item) =>
      item.setAttribute('aria-selected', String(item === row)),
    )
    editor.view.dom.setAttribute('aria-activedescendant', row.id)
    // Only scroll the menu. scrollIntoView could move the lecture itself.
    const bottom = row.offsetTop + row.offsetHeight
    if (row.offsetTop < menu.scrollTop) menu.scrollTop = row.offsetTop
    else if (bottom > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = bottom - menu.clientHeight
  }

  function position() {
    if (!current) return
    const seq = ++revision
    const reference = {
      contextElement: current.decorationNode,
      getBoundingClientRect: () => current?.clientRect?.() || new DOMRect(),
    }
    computePosition(reference, menu, current.floatingUi).then(({ x, y, middlewareData }) => {
      if (seq !== revision) return
      Object.assign(menu.style, {
        left: Math.round(x) + 'px',
        top: Math.round(y) + 'px',
        visibility: middlewareData.hide?.referenceHidden ? 'hidden' : 'visible',
      })
    })
  }

  function draw(props) {
    // Tiptap sends an empty loading state for every keystroke, even for local items.
    // Keep the current element in place until the next set of matches arrives.
    if (props.loading) return
    if (
      !props.items.length ||
      !editor.isFocused ||
      editor.view.composing ||
      !props.decorationNode?.isConnected
    )
      return clear()
    current = props
    const input = editor.view.dom
    if (!menu) {
      menu = el('div', input.parentElement, 'assist')
      menu.id = id
      menu.setAttribute('role', 'listbox')
      menu.setAttribute('aria-label', '补全建议')
      menu.setAttribute('popover', 'manual')
      menu.onpointerdown = (event) => event.preventDefault()
      input.setAttribute('aria-controls', id)
      menu.showPopover()
      input.addEventListener('blur', clear)
      input.addEventListener('compositionstart', clear)
      // The code element remains mounted while the highlighted token is replaced.
      const code = props.decorationNode.closest('code')
      const unwatch = autoUpdate(code || input, menu, position)
      stop = () => {
        unwatch()
        input.removeAttribute('aria-controls')
        input.removeAttribute('aria-activedescendant')
        input.removeEventListener('blur', clear)
        input.removeEventListener('compositionstart', clear)
      }
    }
    menu.replaceChildren()
    props.items.forEach((item, i) => {
      const row = btn(menu, '', () => props.command(item), item.insert)
      row.id = id + '-' + i
      row.tabIndex = -1
      row.setAttribute('role', 'option')
      const label = item.label.endsWith(' …')
        ? item.insert.slice(0, item.caret - item.start) +
          '…' +
          item.insert.slice(item.caret - item.start)
        : item.label
      el('span', row, '', label.split('\n')[0])
    })
    select(0)
    position()
  }

  return {
    onStart: draw,
    onUpdate: draw,
    onExit: clear,
    onKeyDown({ event }) {
      if (!current || event.isComposing) return false
      if (event.key === 'Escape') {
        event.stopPropagation()
        return false // Tiptap dismisses the suggestion without closing the surrounding draft.
      }
      if (menu.style.visibility === 'hidden') return false
      if (event.key === 'Tab' && !event.shiftKey) {
        current.command(current.items[index])
        return true
      }
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return false
      const n = current.items.length
      select((index + (event.key === 'ArrowDown' ? 1 : -1) + n) % n)
      return true
    },
  }
}
