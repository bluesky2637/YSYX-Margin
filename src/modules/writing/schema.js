import { TableKit } from '@tiptap/extension-table'
import { Highlight } from '@tiptap/extension-highlight'
import { imageUrl } from '../../data/pictures.js'
import { StarterKit } from '@tiptap/starter-kit'
import { Image } from '@tiptap/extension-image'
import { MarkdownManager } from '@tiptap/markdown'
import { TaskList, TaskItem } from '@tiptap/extension-list'
import { belowPicture, pictureFormat } from './image-layout.js'
import { getSchema } from '@tiptap/core'
import { DOMSerializer } from '@tiptap/pm/model'
import { pictureNodes, hasWriting, walkDoc, webLink } from '../../data/writing.js'
import { canonical, fenced } from './fences.js'
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'

export const kit = StarterKit.configure({
  codeBlock: false,
  link: {
    openOnClick: false,
    autolink: false,
    linkOnPaste: false,
    isAllowedUri: webLink,
    HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer nofollow' },
  },
  heading: { levels: [1, 2, 3, 4, 5, 6] },
})
export const baseCode = CodeBlockLowlight.extend({
  renderMarkdown(node) {
    return fenced((node.content || []).map((n) => n.text).join(''), canonical(node.attrs?.language))
  },
})
// Local images never get an HTTP URL. Only the file handler may import one.
export const baseImage = Image.extend({
  addAttributes() {
    return { ...this.parent(), side: { default: null } }
  },
  addInputRules: () => [],
  parseHTML: () => [],
  renderHTML: ({ node }) => [
    'span',
    { 'data-local-image': node.attrs.src },
    node.attrs.alt || '图片',
  ],
  renderMarkdown: (node) =>
    '![' +
    String(node.attrs.alt || '图片').replace(/[\[\]\\\r\n]/g, '') +
    '](' +
    node.attrs.src +
    ')',
})
export const richKit = [
  kit,
  Highlight,
  belowPicture,
  TableKit.configure({ table: { renderWrapper: true, cellMinWidth: 68 } }),
  TaskList,
  TaskItem.configure({ nested: true }),
]
const extensions = [...richKit, baseCode, baseImage]
let manager, schema
const markdown = () => (manager ??= new MarkdownManager({ extensions }))
export function fromMarkdown(text) {
  // Marked already knows which tokens belong to code fences. Refuse the
  // whole conversion if the local schema would discard part of a paste.
  const manager = markdown()
  const lexer = manager.instance
  const tokens = lexer.lexer(text)
  const unused = new Set(Object.values(tokens.links || {}).map((ref) => ref.href))
  lexer.walkTokens(tokens, (token) => {
    if (token.type === 'link') unused.delete(token.href)
    if (['html', 'image'].includes(token.type) || (token.type === 'link' && !webLink(token.href)))
      throw Error('保留未支持的 Markdown 原文')
  })
  if (unused.size) throw Error('保留未使用的引用链接')
  const doc = manager.parse(text)
  walkDoc(doc, (n) => {
    if (n.marks?.some((m) => m.type === 'link' && !webLink(m.attrs?.href)))
      throw Error('链接未转换')
    if (n.type === 'image') throw Error('需要本地图片')
    if (n.type === 'codeBlock') n.attrs = { language: canonical(n.attrs?.language) }
  })
  return doc.content
}
export function writingSchema() {
  return (schema ??= getSchema(extensions))
}
export function validateDoc(doc) {
  if (!doc) return
  schema ??= getSchema(extensions)
  schema.nodeFromJSON(doc).check()
}
// The same serializer also runs in the extension worker without a document.
export function portableMarkdown(source, images) {
  const doc = structuredClone(source)
  const nodes = pictureNodes(doc)
  nodes.forEach((n, i) => {
    n.attrs.src = images[i]?.path || ''
  })
  const md = markdown().serialize(doc)
  return { doc, nodes, md }
}
// Serialize a clone at export time, after attachment paths are known.
export function writingJournal(p) {
  if (!hasWriting(p)) return null
  const pictures = pictureNodes(p.doc).map((n) => ({ name: n.attrs.alt }))
  return {
    title: p.title || p.word || '',
    text: p.text,
    pictures,
    rich(images, paint, detect) {
      const { doc, nodes, md } = portableMarkdown(p.doc, images)
      schema ??= getSchema(extensions)
      const root = document.implementation.createHTMLDocument().createElement('div')
      root.append(
        DOMSerializer.fromSchema(schema).serializeFragment(schema.nodeFromJSON(doc).content),
      )
      root.querySelectorAll('[data-local-image]').forEach((n, i) => {
        const { path, name } = images[i]
        if (!path) {
          n.textContent = '缺少图片 · ' + name
          return
        }
        const img = root.ownerDocument.createElement('img')
        img.alt = name
        pictureFormat(img, nodes[i].attrs)
        img.setAttribute('src', path)
        n.replaceWith(img)
      })
      root
        .querySelectorAll('li[data-type="taskItem"] input')
        .forEach((input) => (input.disabled = true))
      const code = []
      walkDoc(doc, (n) => {
        if (n.type === 'codeBlock') code.push(canonical(n.attrs?.language))
      })
      root.querySelectorAll('pre code').forEach((n, i) => {
        const text = n.textContent
        n.innerHTML = paint({ text, language: code[i] === 'auto' ? detect?.(text) : code[i] })
      })
      return { html: root.innerHTML, md }
    },
  }
}

// Render a read-only ProseMirror fragment. No editable instance is needed
// to read a word card or revisit a previous definition.
export function preview(target, record, read) {
  const doc = record?.payload.doc
  if (!doc) return false
  validateDoc(doc)
  const nodes = pictureNodes(doc)
  const fragment = DOMSerializer.fromSchema(schema).serializeFragment(
    schema.nodeFromJSON(doc).content,
  )
  fragment.querySelectorAll('[data-local-image]').forEach((span, i) => {
    const img = document.createElement('img')
    img.alt = nodes[i].attrs.alt
    pictureFormat(img, nodes[i].attrs)
    span.replaceWith(img)
    read(record.assetIds[i])
      .then((data) => {
        if (imageUrl.test(data)) img.src = data
      })
      .catch(() => {
        img.alt = '暂时无法读取图片'
      })
  })
  fragment
    .querySelectorAll('li[data-type="taskItem"] input')
    .forEach((input) => (input.disabled = true))
  const content = document.createElement('div')
  content.className = 'writing-preview'
  content.append(fragment)
  target.append(content)
  return true
}
