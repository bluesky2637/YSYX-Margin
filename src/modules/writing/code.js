import { codePointer } from './code-pointer.js'
import { idleColor } from './idle-color.js'
import { closeHistory } from '@tiptap/pm/history'
import { TextSelection } from '@tiptap/pm/state'
import { textblockTypeInputRule } from '@tiptap/core'
import { el, btn, select } from '../../surfaces/dom.js'
import { languages } from '../../data/languages.js'
import { opening, canonical, closingLength, typedOpener, pairedLine } from './fences.js'
import { enabled, inputWhen } from './markdown.js'
import { baseCode } from './schema.js'

import { highlighter } from './highlighter.js'
function goBelow(editor, pos, trim = 0, tr = editor.state.tr) {
  const { schema } = editor.state
  const node = tr.doc.nodeAt(pos)
  if (node?.type.name !== 'codeBlock') return false
  closeHistory(tr)
  let end = pos + node.nodeSize
  if (trim) {
    tr.delete(end - 1 - trim, end - 1)
    end -= trim
  }
  const after = tr.doc.nodeAt(end)
  if (after?.type.name !== 'paragraph' || after.content.size)
    tr.insert(end, schema.nodes.paragraph.create())
  tr.setSelection(TextSelection.create(tr.doc, end + 1))
  editor.view.dispatch(tr.scrollIntoView())
  editor.view.focus()
  return true
}
export function insertCode(editor) {
  const { $from, empty, from, to } = editor.state.selection
  if ($from.parent.type.name === 'codeBlock') return goBelow(editor, $from.before())
  if (empty && !$from.parent.content.size)
    return editor.chain().focus().setCodeBlock({ language: 'auto' }).run()
  if (!empty) {
    let picture = false
    editor.state.doc.nodesBetween(from, to, (node) => {
      if (node.type.name === 'image') picture = true
    })
    if (picture) return false
  }
  const text = editor.state.doc.textBetween(from, to, '\n')
  const node = editor.schema.nodes.codeBlock.create(
    { language: 'auto' },
    text ? editor.schema.text(text) : null,
  )
  const tr = editor.state.tr.replaceSelectionWith(node, false)
  const end = tr.mapping.map(to, 1)
  let pos
  tr.doc.nodesBetween(Math.max(0, from - 1), Math.min(end, tr.doc.content.size), (n, i) => {
    if (n === node || (n.type.name === 'codeBlock' && i >= from - 1)) pos = i
  })
  if (pos != null) tr.setSelection(TextSelection.create(tr.doc, pos + 1 + text.length))
  editor.view.dispatch(tr.scrollIntoView())
  editor.view.focus()
}
export function codeExtension(syntax, notify, toggleTheme, read) {
  // Per editor, only a space-triggered opening permits a one-line closing suffix.
  let inlineAt = null
  return baseCode
    .extend({
      onTransaction({ editor, transaction }) {
        const { $from } = editor.state.selection
        const pos = $from.parent.type.name === 'codeBlock' ? $from.before() : null
        if (pos !== null && transaction.getMeta('inputRule')) {
          const before = transaction.before.nodeAt(pos)
          inlineAt =
            before?.type.name === 'paragraph' && before.textContent.startsWith('···') ? pos : null
        } else if (
          inlineAt !== null &&
          (inlineAt !== pos ||
            $from.parent.textContent.includes('\n') ||
            transaction.getMeta('paste'))
        ) {
          inlineAt = null
        }
      },
      addProseMirrorPlugins() {
        return [...this.parent().map(idleColor), codePointer()]
      },
      addInputRules() {
        const rule = textblockTypeInputRule({
          find: typedOpener,
          type: this.type,
          getAttributes: (m) => ({ language: opening(m[0].trim())?.language || 'auto' }),
        })
        return [inputWhen(rule, () => enabled(read(), 'fences'))]
      },
      addKeyboardShortcuts() {
        const defaults = this.parent?.() || {}
        function leave(editor, key) {
          const { $from, empty } = editor.state.selection
          if (editor.view.composing || $from.parent.type.name !== 'codeBlock') return false
          const pos = $from.before()
          if (key === 'Mod-Enter') return goBelow(editor, pos)
          if (
            !enabled(read(), 'fences') ||
            !empty ||
            $from.parentOffset !== $from.parent.content.size
          )
            return false
          const trim = closingLength($from.parent.textContent, key === 'Enter' && inlineAt === pos)
          return !!trim && goBelow(editor, pos, trim)
        }
        return {
          ...defaults,
          'Mod-Enter': ({ editor }) => leave(editor, 'Mod-Enter'),
          Space: ({ editor }) => leave(editor, 'Space'),
          Enter: (ctx) => {
            const { editor } = ctx
            const { $from, empty } = editor.state.selection
            if (editor.view.composing || !empty || $from.parentOffset !== $from.parent.content.size)
              return false
            const node = $from.parent
            if (enabled(read(), 'fences') && node.type.name === 'paragraph') {
              const pair = pairedLine(node.textContent)
              if (pair) {
                const { schema, tr } = editor.state
                const code = schema.nodes.codeBlock.create(
                  { language: pair.language, belowPicture: node.attrs.belowPicture },
                  pair.text ? schema.text(pair.text) : null,
                )
                const pos = $from.before()
                tr.replaceWith(pos, $from.after(), code)
                return goBelow(editor, pos, 0, tr)
              }
              const start = opening(node.textContent)
              if (start)
                return editor
                  .chain()
                  .deleteRange({ from: $from.start(), to: $from.end() })
                  .setCodeBlock({ language: start.language })
                  .run()
            }
            return leave(editor, 'Enter') || (defaults.Enter?.(ctx) ?? false)
          },
        }
      },
      addNodeView() {
        return ({ node, editor, getPos }) => {
          const dom = document.createElement('div')
          dom.className = 'write-code'
          const head = el('div', dom, 'write-code-head')
          head.contentEditable = 'false'
          const lang = select(
            head,
            Object.entries(languages),
            canonical(node.attrs.language),
            (language) => {
              const pos = getPos()
              if (pos == null) return
              const tr = editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, language })
              if (!tr.selection.$from.depth || tr.selection.$from.before() !== pos)
                tr.setSelection(TextSelection.create(tr.doc, pos + 1))
              editor.view.dispatch(tr)
              editor.view.focus()
            },
          )
          lang.setAttribute('aria-label', '代码语言')
          const detected = el('span', head, 'write-detect')
          const theme = btn(
            head,
            '',
            toggleTheme,
            '切换全部正文代码块的浅色和深色背景',
            'write-theme',
          )
          theme.setAttribute('aria-label', '切换代码块背景')
          theme.onmousedown = (e) => e.preventDefault()
          el('span', theme, 'to-dark', '深色')
          el('span', theme, 'to-light', '浅色')
          btn(
            head,
            '复制',
            async () => {
              await navigator.clipboard.writeText(node.textContent)
              notify('已复制代码')
            },
            '复制原始代码',
          )
          const exit = btn(
            head,
            '下方写字',
            () => goBelow(editor, getPos()),
            '另起一行输入 ··· 后回车，或直接按 Ctrl + Enter',
            'write-exit',
          )
          exit.setAttribute('aria-keyshortcuts', 'Control+Enter Meta+Enter')
          exit.dataset.keys = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ ↵' : 'Ctrl ↵'
          const pre = el('pre', dom)
          const gutter = el('span', pre, 'write-line-numbers')
          gutter.setAttribute('aria-hidden', 'true')
          gutter.contentEditable = 'false'
          const contentDOM = el('code', pre)
          contentDOM.spellcheck = false
          const sync = () => {
            dom.toggleAttribute('data-below-picture', !!node.attrs.belowPicture)
            const text = node.textContent
            const count = text.split('\n').length
            if (count !== Number(gutter.dataset.lines)) {
              gutter.dataset.lines = String(count)
              gutter.setAttribute(
                'data-numbers',
                count > 1 && count <= 4000
                  ? Array.from({ length: count }, (_, i) => i + 1).join('\n')
                  : '',
              )
            }
            const tag = canonical(node.attrs.language)
            if (lang.value !== tag) lang.value = tag
            const auto = tag === 'auto' && syntax?.detect(text)
            const label = auto && auto !== 'plain' ? languages[auto] : ''
            if (detected.textContent !== label) detected.textContent = label
          }
          sync()
          return {
            dom,
            contentDOM,
            update(next) {
              if (next.type !== node.type) return false
              node = next
              sync()
              return true
            },
            stopEvent: (e) => head.contains(e.target) || gutter.contains(e.target),
            ignoreMutation: (m) =>
              m.type !== 'selection' && (head.contains(m.target) || gutter.contains(m.target)),
          }
        }
      },
    })
    .configure({
      enableTabIndentation: true,
      tabSize: 2,
      lowlight: highlighter(syntax),
      defaultLanguage: 'auto',
    })
}
