// The extension worker checks the portable tree and the order of local
// attachments without importing the editor or requiring a browser DOM.
export function walkDoc(doc, visit) {
  if (!doc) return
  const stack = [doc]
  while (stack.length) {
    const n = stack.pop()
    visit(n)
    if (n.content) for (let i = n.content.length - 1; i >= 0; i--) stack.push(n.content[i])
  }
}
export function pictureNodes(doc) {
  const pictures = []
  walkDoc(doc, (n) => {
    if (n.type === 'image') pictures.push(n)
  })
  return pictures
}
const types = new Set([
  'paragraph',
  'text',
  'image',
  'codeBlock',
  'blockquote',
  'hardBreak',
  'heading',
  'bulletList',
  'listItem',
  'orderedList',
  'taskList',
  'taskItem',
  'horizontalRule',
  'table',
  'tableRow',
  'tableCell',
  'tableHeader',
])
const marks = new Set(['code', 'italic', 'bold', 'strike', 'underline', 'highlight', 'link'])
export function webLink(value) {
  if (
    typeof value !== 'string' ||
    !/^(?:https?:\/\/|mailto:)/i.test(value) ||
    /[\x00-\x20]/.test(value)
  )
    return false
  try {
    return ['https:', 'http:', 'mailto:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}
function validCell(attrs = {}) {
  const { rowspan = 1, colspan = 1, colwidth, align } = attrs
  return (
    Number.isInteger(rowspan) &&
    rowspan >= 1 &&
    rowspan <= 65534 &&
    Number.isInteger(colspan) &&
    colspan >= 1 &&
    colspan <= 1000 &&
    (align == null || ['left', 'right', 'center'].includes(align)) &&
    (colwidth == null ||
      (Array.isArray(colwidth) &&
        colwidth.length === colspan &&
        colwidth.every((v) => Number.isInteger(v) && v >= 0 && v <= 100000)))
  )
}
export function validWriting(p, count) {
  if (p.writing !== undefined && typeof p.writing !== 'boolean') return false
  if (p.doc === undefined) return !count && p.text === undefined
  if (
    !p.writing ||
    typeof p.text !== 'string' ||
    p.doc?.type !== 'doc' ||
    !Array.isArray(p.doc.content) ||
    !p.doc.content.length
  )
    return false
  let images = 0
  try {
    walkDoc(p.doc, (n) => {
      if (n !== p.doc && !types.has(n.type)) throw Error()
      if (n.content !== undefined && !Array.isArray(n.content)) throw Error()
      if (n.type === 'text' && (typeof n.text !== 'string' || !n.text)) throw Error()
      if (n.marks && (!Array.isArray(n.marks) || n.marks.some((m) => !marks.has(m.type))))
        throw Error()
      if (
        n.attrs?.belowPicture != null &&
        (!['paragraph', 'heading', 'codeBlock'].includes(n.type) ||
          typeof n.attrs.belowPicture !== 'boolean')
      )
        throw Error()
      if (
        n.type === 'heading' &&
        n.attrs?.level != null &&
        ![1, 2, 3, 4, 5, 6].includes(n.attrs.level)
      )
        throw Error()
      if (n.type === 'taskItem' && n.attrs?.checked != null && typeof n.attrs.checked !== 'boolean')
        throw Error()
      if (n.marks?.some((m) => m.type === 'link' && !webLink(m.attrs?.href))) throw Error()
      if (
        n.type === 'table' &&
        (!n.content?.length || !n.content.every((row) => row.type === 'tableRow'))
      )
        throw Error()
      if (
        n.type === 'tableRow' &&
        n.content?.some((cell) => !['tableCell', 'tableHeader'].includes(cell.type))
      )
        throw Error()
      if (
        (n.type === 'tableCell' || n.type === 'tableHeader') &&
        (!n.content?.length || !validCell(n.attrs))
      )
        throw Error()
      if (n.type === 'image') {
        if (!/^local:[\da-f-]{36}$/i.test(n.attrs?.src) || typeof n.attrs?.alt !== 'string')
          throw Error()
        if (n.attrs.side != null && !['left', 'right', 'block'].includes(n.attrs.side))
          throw Error()
        const { width } = n.attrs
        if (width != null && (!Number.isSafeInteger(width) || width < 1 || width > 100000))
          throw Error()
        images++
      }
      if (
        n.type === 'codeBlock' &&
        n.attrs?.language != null &&
        typeof n.attrs.language !== 'string'
      )
        throw Error()
    })
    return count == null || count === images
  } catch {
    return false
  }
}
export const hasWriting = (p) =>
  !!(p.text?.trim() || p.doc?.content?.some((n) => n.type !== 'paragraph'))
