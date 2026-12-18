import type { Module } from '../../contracts'
import { validWriting } from '../../data/writing.js'
import { validTitle } from '../../data/title.js'

export default {
  id: 'text',
  requires: ['writing'],
  paperWidthLabel: '文字笔记',
  label: '文字笔记',
  description: '双击页边新建独立笔记，可按标题回看。选中原文后点「＋文字」可关联划线。',
  validate: (p) => p.writing && validWriting(p) && validTitle(p.title, 80),
  summary: (p) => p.title || p.text?.trim().slice(0, 110) || '随手记',
  journal: (n, prefs, descriptor) => descriptor('writing')?.journal?.(n, prefs) ?? null,
  activate(c) {
    const editor = c.use('writing')!
    c.card<string | { text: string; html: string }>({
      width: 320,
      minWidth: 200,
      stretchInMargin: true,
      previewOnExpand: true,
      order: 10,
      quickLabel: '文字',
      double: true,
      paste: {
        type: 'text',
        priority: 1,
        read: (text, html = '') => (html ? { text, html } : text),
      },
      async create(save, text = '') {
        if (!(await c.finishEdit())) return
        const note = await save(
          typeof text === 'string' ? editor.seed(text) : editor.richSeed(text.text, text.html),
        )
        editor.focus(note.id)
      },
      mount: editor.margin,
    })
  },
} satisfies Module
