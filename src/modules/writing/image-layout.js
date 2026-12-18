import { closeHistory } from '@tiptap/pm/history'
import { TextSelection } from '@tiptap/pm/state'
import { Extension } from '@tiptap/core'

// Sizing and alignment are just attributes on the existing local picture.
// Text remains in normal, editable paragraphs in the same document.
export function nextSide(current, width, available) {
  if (current === 'block') return 'block'
  if (!width || width > available * 0.6) return null
  return current === 'right' ? 'right' : 'left'
}
export function contentWidth(figure) {
  const parent = figure.parentElement
  if (!parent) return 0
  const css = getComputedStyle(parent)
  return Math.max(
    1,
    parent.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight),
  )
}
export const belowPicture = Extension.create({
  name: 'belowPicture',
  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading', 'codeBlock'],
        attributes: {
          belowPicture: {
            default: null,
            keepOnSplit: false,
            parseHTML: (el) => (el.hasAttribute('data-below-picture') ? true : null),
            renderHTML: (attrs) => (attrs.belowPicture ? { 'data-below-picture': 'true' } : {}),
          },
        },
      },
    ]
  },
})

// Explicitly placing the cursor below a diagram should keep its explanation
// in place. Reuse a blank or existing clear paragraph rather than duplicating it.
export function imageCaret(tr, from, below) {
  const $from = tr.doc.resolve(from)
  let pos = from + tr.doc.nodeAt(from).nodeSize
  let n = tr.doc.nodeAt(pos)
  const paragraph = tr.doc.type.schema.nodes.paragraph
  if (below) {
    while (
      n &&
      pos < $from.end() &&
      n.type.name !== 'image' &&
      !n.attrs.belowPicture &&
      !(n.type === paragraph && !n.content.size)
    ) {
      pos += n.nodeSize
      n = tr.doc.nodeAt(pos)
    }
  }
  if (pos >= $from.end()) n = null
  if (n?.attrs.belowPicture && (below || n.content.size)) {
    if (!below) tr.insert(pos, paragraph.create())
  } else if (n?.type === paragraph) {
    if (!!n.attrs.belowPicture !== below)
      tr.setNodeMarkup(pos, undefined, { ...n.attrs, belowPicture: below || null })
  } else if (below || !n?.isTextblock || n.type.name === 'codeBlock') {
    tr.insert(pos, paragraph.create({ belowPicture: below || null }))
  }
  tr.setSelection(TextSelection.create(tr.doc, pos + 1))
}
export function writeBelow(editor, from) {
  if (
    editor.isDestroyed ||
    editor.view.composing ||
    from == null ||
    editor.state.doc.nodeAt(from)?.type.name !== 'image'
  )
    return false
  const tr = closeHistory(editor.state.tr)
  imageCaret(tr, from, true)
  editor.view.dispatch(tr.scrollIntoView())
  editor.view.focus()
  return true
}

// Scan the current sequence of blocks only, stopping at an earlier break.
export function leavePicture(editor) {
  const { empty, $from } = editor.state.selection
  if (!empty || editor.isActive('codeBlock') || $from.parent.attrs.belowPicture) return false
  for (let depth = $from.depth - 1; depth >= 0; depth--) {
    const parent = $from.node(depth)
    for (let index = $from.index(depth) - 1; index >= 0; index--) {
      const block = parent.child(index)
      if (block.attrs.belowPicture || block.type.name === 'horizontalRule') return false
      if (block.type.name === 'image') {
        if (!['left', 'right'].includes(block.attrs.side)) return false
        return writeBelow(editor, $from.posAtIndex(index, depth))
      }
    }
  }
  return false
}
export function pictureFormat(img, { width, side }) {
  if (width) img.width = width
  if (side === 'left' || side === 'right') img.dataset.pictureSide = side
}
