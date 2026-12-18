import type { Module } from '../../contracts'
import { validWriting } from '../../data/writing.js'

export default {
  id: 'code',
  requires: ['writing'],
  optional: ['syntax'],
  label: '代码块',
  paperWidthLabel: '代码笔记',
  description: '使用同一个编辑器，从高亮代码块开始。可在下方继续输入文字和图片。',
  summary: (p) => p.title || p.text?.trim().slice(0, 110) || '代码笔记',
  validate: (p) => p.writing && validWriting(p),
  journal(n, prefs, descriptor) {
    const entry = descriptor('writing')?.journal?.(n, prefs)
    if (!entry) return null
    const blocks = n.payload.doc.content.filter(
      (node) => node.type !== 'paragraph' || node.content?.length,
    )
    if (blocks.length !== 1 || blocks[0].type !== 'codeBlock') return entry
    return {
      ...entry,
      format: 'code',
      language: blocks[0].attrs.language,
      text: blocks[0].content?.[0]?.text || '',
    }
  },
  activate(c) {
    const editor = c.use('writing')!
    c.card({
      width: 370,
      minWidth: 200,
      stretchInMargin: true,
      previewOnExpand: true,
      order: 30,
      quickLabel: '代码',
      paste: {
        type: 'text',
        priority: 50,
        read(text, html = '') {
          if (editor.richPaste(text, html)) return null
          const fenced = !!editor.pasteFences(text)
          if (!fenced && (c.use('syntax.tokens')?.detect(text) || 'plain') === 'plain') return null
          return { text, language: fenced ? '' : 'auto' }
        },
      },
      async create(save, value = { text: '', language: 'auto' }) {
        if (!(await c.finishEdit())) return
        const n = await save(editor.seed(value.text, value.language))
        editor.focus(n.id, value.text ? 'end' : 'start')
      },
      mount: editor.margin,
    })
  },
} satisfies Module
