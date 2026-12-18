import { choices } from './engine.js'
import { flip, hide, shift } from '@floating-ui/dom'
import { completionPopup } from './popup.js'

// The optional vocabulary supplies local keywords. Tiptap tracks the range,
// dismisses stale suggestions and restores keyboard navigation after selection.
export function completions(editor, dismiss) {
  return {
    editor,
    dismissOnOutsideClick: false,
    placement: 'bottom-start',
    offset: { mainAxis: 7 },
    flip: false,
    floatingUi: {
      strategy: 'fixed',
      middleware: [flip({ crossAxis: false, padding: 8 }), shift({ padding: 8 }), hide()],
    },
    findSuggestionMatch({ $position: p }) {
      if (
        editor.view.composing ||
        p.parent.type.name !== 'codeBlock' ||
        p.parent.content.size > 80000
      )
        return null
      const text = p.parent.textContent
        .slice(Math.max(0, p.parentOffset - 96), p.parentOffset)
        .match(/[A-Za-z_]\w+$/)?.[0]
      return text && text.length <= 64
        ? { range: { from: p.pos - text.length, to: p.pos }, query: text, text }
        : null
    },
    items: () => {
      const p = editor.state.selection.$from
      return choices(p.parent.textContent, p.parentOffset, p.parent.attrs.language || 'auto')
    },
    command({ range, props }) {
      editor
        .chain()
        .focus()
        .insertContentAt(range, { type: 'text', text: props.insert })
        .setTextSelection(range.from + props.caret - props.start)
        .run()
      dismiss()
    },
    render: () => completionPopup(editor),
  }
}
