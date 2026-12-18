import { DOMParser as SchemaParser, Slice, Fragment } from '@tiptap/pm/model'
import { canonical } from './fences.js'
import { markdownPaste } from './markdown.js'
import { writingSchema } from './schema.js'
import { webLink } from '../../data/writing.js'

// Browser HTML stays inside a detached template. ProseMirror's schema decides
// what becomes a mark or a node. Never import the source site's widgets or CSS.
function clean(html) {
  const inert = document.implementation.createHTMLDocument()
  const template = inert.createElement('template')
  template.innerHTML = html
  const root = template.content
  for (const e of root.querySelectorAll(
    'button,script,style,noscript,link,meta,iframe,object,embed,svg,canvas,[hidden],[role=button],[aria-hidden=true]',
  ))
    e.remove()
  for (const img of root.querySelectorAll('img')) img.replaceWith(img.getAttribute('alt') || '')
  for (const link of root.querySelectorAll('a')) {
    if (!webLink(link.getAttribute('href'))) link.removeAttribute('href')
    link.removeAttribute('class')
    link.removeAttribute('target')
    link.removeAttribute('rel')
  }
  for (const pre of root.querySelectorAll('pre')) {
    const node = pre.querySelector('code') || pre
    const lang =
      node.dataset.language ||
      pre.dataset.language ||
      /(?:^|\s)(?:lang|language)-([\w+.-]+)/i.exec(node.className + ' ' + pre.className)?.[1]
    for (const br of node.querySelectorAll('br')) br.replaceWith('\n')
    const code = inert.createElement('code')
    code.className = 'language-' + canonical(lang)
    code.textContent = node.textContent
    pre.replaceChildren(code)
  }
  for (const col of root.querySelectorAll('col')) col.removeAttribute('width')
  for (const cell of root.querySelectorAll('td,th')) {
    cell.removeAttribute('colwidth')
    for (const [name, max] of [
      ['colspan', 1000],
      ['rowspan', 65534],
    ]) {
      if (!cell.hasAttribute(name)) continue
      const n = Number(cell.getAttribute(name))
      if (!Number.isInteger(n) || n < 1 || n > max) cell.removeAttribute(name)
    }
  }
  for (const e of root.querySelectorAll('[style]')) {
    const s = e.style
    const props = [
      'font-weight',
      'font-style',
      'text-decoration',
      'text-decoration-line',
      'text-align',
    ]
    const keep = props.map((k) => [k, s.getPropertyValue(k)])
    e.removeAttribute('style')
    for (const [key, value] of keep) if (value) e.style.setProperty(key, value)
  }
  return template
}

export function prepareHTML(html) {
  return clean(html).innerHTML
}
const structured =
  /<(?:table|thead|tbody|tr|t[hd]|h[1-6]|blockquote|ol|ul|li|pre|hr|strong|b|em|i|code|mark|a|s|del|u)(?:\s|>)/i
export function richSource(html) {
  return (
    !!html &&
    (structured.test(html) ||
      /font-weight:\s*(?:[6-9]00|bold)|font-style:\s*italic|text-decoration[^:]*:\s*(?:underline|line-through)/i.test(
        html,
      ))
  )
}

// Only a rectangular, tab-separated selection can be reconstructed reliably.
// In particular, leave spaces, C indentation and ambiguous prose alone.
export function tabularText(text) {
  if (!text.includes('\t') || !text.includes('\n')) return null
  const rows = text
    .replace(/\r?\n$/, '')
    .split(/\r?\n/)
    .map((r) => r.split('\t'))
  if (
    rows.length < 2 ||
    rows[0].length < 2 ||
    rows.some((r) => r.length !== rows[0].length || !r[0].trim())
  )
    return null
  return [
    {
      type: 'table',
      content: rows.map((r, i) => ({
        type: 'tableRow',
        content: r.map((value) => ({
          type: i ? 'tableCell' : 'tableHeader',
          content: [
            { type: 'paragraph', ...(value ? { content: [{ type: 'text', text: value }] } : {}) },
          ],
        })),
      })),
    },
  ]
}

export function pasteBody(text, mode) {
  return (mode === 'smart' && tabularText(text)) || markdownPaste(text, mode)
}

export function richSeed(html) {
  if (!richSource(html)) return null
  const root = clean(html).content
  const doc = SchemaParser.fromSchema(writingSchema()).parse(root)
  if (!doc.textContent.trim() && !root.querySelector('hr,table')) return null
  doc.check()
  return { writing: true, doc: doc.toJSON(), text: doc.textBetween(0, doc.content.size, '\n') }
}

export function clipboardProps(editor, preferences) {
  let literalUntil = 0
  return {
    key(event) {
      literalUntil =
        event.shiftKey && (event.ctrlKey || event.metaKey) && event.code === 'KeyV'
          ? performance.now() + 1500
          : 0
    },
    paste(view, event) {
      const clip = event.clipboardData
      const literal = performance.now() < literalUntil
      literalUntil = 0
      if (!clip || editor().isActive('codeBlock')) return false
      const text = clip.getData('text/plain')
      if (literal && text) {
        const { schema, tr } = view.state
        const lines = text.replace(/\r\n?/g, '\n').split('\n')
        const blocks = lines.map((line) =>
          schema.nodes.paragraph.create(null, line ? schema.text(line) : null),
        )
        view.dispatch(
          tr.replaceSelection(new Slice(Fragment.fromArray(blocks), 1, 1)).scrollIntoView(),
        )
        event.preventDefault()
        return true
      }
      const html = clip.getData('text/html')
      // Some spreadsheet apps also offer a screenshot of the same range.
      if (clip.files.length) {
        if (!/<table[\s>]/i.test(html) || !view.pasteHTML(html)) return false
        event.preventDefault()
        return true
      }
      // Use native slice fitting and TableKit cell selection when the clipboard
      // contains rendered content. A flattened text/plain must not win here.
      if (html && (richSource(html) || html.includes('data-pm-slice'))) return false
      const body = pasteBody(text, preferences().paste)
      if (!body) return false
      const inline = body.length === 1 && body[0].type === 'paragraph' && body[0].content?.length
      if (!editor().commands.insertContent(inline ? body[0].content : body)) return false
      event.preventDefault()
      return true
    },
  }
}
