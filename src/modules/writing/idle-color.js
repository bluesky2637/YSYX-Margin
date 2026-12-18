import { Plugin } from '@tiptap/pm/state'
import { ReplaceStep } from '@tiptap/pm/transform'

// Ordinary typing replaces inline content in a single textblock. No code
// was added or changed, so keep its decorations without parsing the document.
function proseEdit(tr) {
  if (tr.steps.length !== 1) return false
  const step = tr.steps[0]
  if (!(step instanceof ReplaceStep) || step.slice.openStart || step.slice.openEnd) return false
  const from = tr.before.resolve(step.from)
  return (
    from.parent.isTextblock &&
    !from.parent.type.spec.code &&
    from.sameParent(tr.before.resolve(step.to)) &&
    (!step.slice.size || step.slice.content.firstChild.isInline)
  )
}

// Keep the official Lowlight grammar and decoration builder. For larger
// documents, map existing ranges through edits until the user pauses. The
// refresh transaction only changes decorations, never text, selection or undo.
export function idleColor(plugin) {
  const { key, state } = plugin.spec
  if (!plugin.key.startsWith('lowlight$') || !key || !state) return plugin
  let pending = false
  return new Plugin({
    ...plugin.spec,
    state: {
      ...state,
      apply(tr, marks, old, next) {
        if (tr.getMeta(key) === 'refresh') {
          pending = false
          return state.init.call(plugin, {}, next)
        }
        if (!tr.docChanged) return marks
        if (!pending && proseEdit(tr)) return marks.map(tr.mapping, tr.doc)
        if (!pending && tr.doc.content.size < 4000 && tr.getMeta('composition') == null)
          return state.apply.call(plugin, tr, marks, old, next)
        pending = true
        return marks.map(tr.mapping, tr.doc)
      },
    },
    view(view) {
      let timer
      function refresh() {
        if (view.isDestroyed || !pending) return
        if (view.composing) {
          timer = setTimeout(refresh, 120)
          return
        }
        view.dispatch(
          view.state.tr
            .setMeta(key, 'refresh')
            .setMeta('addToHistory', false)
            .setMeta('preventUpdate', true),
        )
      }
      return {
        update(current, previous) {
          if (!pending || current.state.doc === previous.doc) return
          clearTimeout(timer)
          timer = setTimeout(refresh, 260)
        },
        destroy() {
          clearTimeout(timer)
        },
      }
    },
  })
}
