import { Editor } from '@tiptap/core'
import { StarterKit } from '@tiptap/starter-kit'
import { Placeholder } from '@tiptap/extension-placeholder'
import { el, saveShortcut } from '../../surfaces/dom.js'
import { pasteBody } from './clipboard.js'

export const paragraph = (text) => ({
  type: 'paragraph',
  ...(text ? { content: [{ type: 'text', text }] } : {}),
})
export function seed(text = '', language = '', plain = false, paste = 'smart') {
  let content = text.split(/\r?\n/).map(paragraph)
  if (language)
    content = [
      {
        type: 'codeBlock',
        attrs: { language },
        ...(text ? { content: [{ type: 'text', text }] } : {}),
      },
      paragraph(''),
    ]
  else if (!plain) content = pasteBody(text, paste) ?? content
  return { writing: true, doc: { type: 'doc', content }, text }
}

// A title or a dictionary import is a plain string, with no HTML or file input.
export function lineField(
  c,
  parent,
  value,
  { label, placeholder, submit, cancel, select = false, cls },
) {
  const root = el('div', parent, 'write-line ' + (cls || ''))
  const editor = new Editor({
    element: root,
    injectCSS: false,
    extensions: [
      StarterKit.configure({ link: false, codeBlock: false, trailingNode: false }),
      Placeholder.configure({ placeholder }),
    ],
    enableInputRules: false,
    enablePasteRules: false,
    content: { type: 'doc', content: [paragraph(value || '')] },
    editorProps: {
      attributes: {
        class: 'write-line-body',
        spellcheck: 'false',
        autocorrect: 'off',
        translate: 'no',
        writingsuggestions: 'false',
        'aria-label': label,
        role: 'textbox',
      },
      handlePaste(view, event) {
        const text = event.clipboardData?.getData('text/plain')
        if (!text) return false
        view.dispatch(view.state.tr.insertText(text.replace(/[\r\n]+/g, ' ')))
        return true
      },
      handleKeyDown(view, event) {
        if (event.isComposing || view.composing || event.keyCode === 229) return false
        if (event.key === 'Escape') {
          event.stopPropagation()
          if (cancel) cancel()
          else c.close()
          return true
        }
        if (event.key !== 'Enter' && !(submit && saveShortcut(event))) return false
        submit?.()
        return true
      },
    },
  })
  c.onDismiss(() => editor.destroy())
  return {
    text: () => editor.getText({ blockSeparator: ' ' }),
    focus: () => editor.commands.focus(select ? 'all' : 'end'),
  }
}
