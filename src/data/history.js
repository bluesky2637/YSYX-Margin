import { equal } from './model.js'

// Coalesce only consecutive saves made by a single editor session, never intervening
// layout edits or content from another tab. Persistent history remains per revision.
export function pushUndo(stack, event, session) {
  const prev = stack.at(-1)
  const consecutive = session && prev && prev.id === event.id && prev.revision === event.revision - 1
  if (consecutive && !event.created && (session === prev.session || (prev.created && session.fresh))) {
    if (!prev.created) {
      prev.from = { ...event.from, ...prev.from }
      prev.to = { ...prev.to, ...event.to }
      if (equal(prev.from, prev.to)) stack.pop()
    }
    if (prev.created) prev.snapshot = { ...prev.snapshot, ...event.to }
    prev.session = session
    prev.revision = event.revision
    return
  }
  stack.push({ ...event, session })
  if (stack.length > 100) stack.shift()
}
