import { DragGesture } from '@use-gesture/vanilla'
import { closeHistory } from '@tiptap/pm/history'
import { contentWidth, nextSide, imageCaret, writeBelow } from './image-layout.js'
import { el, btn, select } from '../../surfaces/dom.js'

// use-gesture handles mouse, touch and pointer capture. Store width and alignment.
// The image keeps its intrinsic aspect ratio, even in a narrower workspace.
export function imageView({ node, editor, getPos }, assets, reveal) {
  // Initial pictures belong to the opening view, which may have stopped
  // following the caret. Only subsequent insertions can request their own scroll.
  const inserted = editor.isInitialized
  const dom = document.createElement('figure')
  dom.className = 'write-image'
  dom.contentEditable = 'false'
  const frame = el('div', dom, 'write-image-frame')
  const img = el('img', frame)
  img.alt = node.attrs.alt
  img.draggable = false
  let alive = true
  let align
  function draw(width, side = node.attrs.side) {
    dom.dataset.pictureSide = side || 'block'
    const flow = side === 'left' || side === 'right'
    dom.style.width = flow && width ? width + 'px' : ''
    img.style.width = width ? width + 'px' : ''
    img.style.height = 'auto'
    if (align) align.value = side || 'block'
  }
  function commit(width, side = nextSide(node.attrs.side, width, contentWidth(dom)), jump = false) {
    const from = getPos()
    if (!alive || from == null || editor.isDestroyed || editor.view.composing) return
    const current = editor.state.doc.nodeAt(from)
    if (current?.attrs.src !== node.attrs.src) return
    if ((side === 'left' || side === 'right') && !editor.isFocused) jump = true
    const tr = closeHistory(editor.state.tr)
    tr.setMeta('imageResize', true)
    if (current.attrs.width !== width || current.attrs.side !== side)
      tr.setNodeMarkup(from, undefined, { ...current.attrs, width, height: null, side })
    if (jump) imageCaret(tr, from, false)
    if (tr.docChanged || tr.selectionSet) editor.view.dispatch(tr)
    draw(width, side)
    if (jump) editor.view.focus()
  }
  const handle = el('span', frame)
  handle.dataset.resizeHandle = 'bottom-right'
  handle.title = '拖动这里等比缩放'
  handle.onmousedown = (e) => e.preventDefault()
  // Preview in the view, commit one undoable transaction on release.
  const gesture = new DragGesture(
    handle,
    ({ first, last, movement: [dx, dy], memo, canceled, event }) => {
      if (first)
        memo = { width: img.offsetWidth, height: img.offsetHeight, limit: contentWidth(dom) }
      if (!memo) return
      frame.classList.toggle('resizing', !last)
      if ((last && dx === 0 && dy === 0) || canceled || event.type === 'pointercancel') {
        draw(node.attrs.width)
        return
      }
      const delta =
        Math.abs(dx) >= Math.abs(dy)
          ? node.attrs.side === 'right'
            ? -dx
            : dx
          : (dy * memo.width) / Math.max(1, memo.height)
      const width = Math.min(memo.limit, Math.max(32, Math.round(memo.width + delta)))
      if (last) commit(width)
      else draw(width, nextSide(node.attrs.side, width, memo.limit))
      return memo
    },
    {
      threshold: 0,
      pointer: { capture: true },
      preventDefault: true,
      eventOptions: { passive: false },
    },
  )
  draw(node.attrs.width)
  const tools = el('div', dom, 'write-image-tools')
  tools.setAttribute('role', 'group')
  tools.setAttribute('aria-label', '调整图片宽度')
  tools.onmousedown = (e) => {
    if (!e.target.closest('select')) e.preventDefault()
  }
  align = select(
    tools,
    [
      ['block', '独占一行'],
      ['left', '图左文右'],
      ['right', '图右文左'],
    ],
    node.attrs.side || 'block',
    (side) => {
      const max = contentWidth(dom)
      let width = node.attrs.width
      if (side !== 'block' && (!width || width > max * 0.6))
        width = Math.max(1, Math.round(Math.min(img.offsetWidth || max, max * 0.42)))
      commit(width, side, side !== 'block')
    },
  )
  align.setAttribute('aria-label', '图片排版')
  align.title = '图文并排，窄屏自动上下排列'
  for (const ratio of [25, 50, 75, 100]) {
    btn(
      tools,
      ratio + '%',
      () => commit(Math.max(1, Math.round((contentWidth(dom) * ratio) / 100))),
      '设为正文宽度的 ' + ratio + '%',
    )
  }
  btn(
    tools,
    '图下写',
    () => {
      if (alive) writeBelow(editor, getPos())
    },
    '从图片下方继续写 · Alt + Enter',
  )
  btn(tools, '原图', () => commit(null), '恢复原图宽度，最大不超过正文')
  btn(
    tools,
    '移除',
    () => {
      const from = getPos()
      if (from != null)
        editor
          .chain()
          .focus()
          .deleteRange({ from, to: from + node.nodeSize })
          .run()
    },
    '移除图片',
    'write-image-delete',
  )
  Promise.resolve()
    .then(() => assets.get(node.attrs.src))
    .then((src) => {
      if (!alive) return
      img.onload = () => {
        if (
          inserted &&
          alive &&
          !editor.isDestroyed &&
          editor.isFocused &&
          getPos() + node.nodeSize + 1 === editor.state.selection.from
        )
          reveal()
      }
      img.src = src
    })
    .catch(() => {
      img.alt = '图片无法读取 · ' + node.attrs.alt
    })
  return {
    dom,
    update(next) {
      if (next.type !== node.type || next.attrs.src !== node.attrs.src) return false
      node = next
      img.alt = node.attrs.alt
      draw(node.attrs.width)
      return true
    },
    ignoreMutation: () => true,
    stopEvent: (e) => tools.contains(e.target) || handle.contains(e.target),
    destroy() {
      alive = false
      img.onload = null
      gesture.destroy()
    },
  }
}
