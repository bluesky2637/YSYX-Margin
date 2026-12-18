import { titleOf } from '../data/title.js'
import { hasWriting } from '../data/writing.js'

// Untouched double-clicks are local editor instances. No record, tombstone,
// undo item or history entry is written until there is something to keep.
export function blankNotes(store, render) {
  const drafts = new Map()
  const get = (id) => !store.map.has(id) && drafts.get(id)?.note
  function stage(note) {
    const draft = { ...note, revision: 0, createdAt: Date.now() }
    drafts.set(note.id, { note: draft })
    render()
    return draft
  }
  function discard(id, refresh = true) {
    const item = drafts.get(id)
    if (!item || item.saving || store.map.has(id)) return false
    drafts.delete(id)
    if (refresh) render()
    return true
  }
  async function write(base, patch, asset, session) {
    const item = drafts.get(base.id)
    if (item.saving) {
      const saved = await item.saving
      return store.patch(saved, patch, asset, false, session)
    }
    const note = { ...item.note, ...patch }
    if (
      !asset &&
      !titleOf(note.payload) &&
      !hasWriting(note.payload) &&
      !note.extensions?.relatedIds?.length &&
      !patch.anchor &&
      !patch.extensions
    ) {
      item.note = note
      render()
      return note
    }
    item.saving = store.commit({ op: 'create', note, asset }, true, session)
    try {
      const saved = await item.saving
      drafts.delete(base.id)
      return saved
    } finally {
      item.saving = null
    }
  }
  return {
    stage,
    discard,
    get,
    write,
    visible: () => [...drafts.keys()].map(get).filter(Boolean),
    active: () => drafts.size > 0,
  }
}
