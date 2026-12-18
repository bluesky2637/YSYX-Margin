import { REC } from '../../data/model.js'

// Preserve arbitrary Chinese substrings, partial identifiers and punctuation.
// Cache one normalized projection per note, never documents or attachments.
export function searchIndex(storage) {
  let ready, ordered
  const rows = new Map()
  function update(id, n) {
    if (!ready) return
    ordered = null
    if (!n) {
      rows.delete(id)
      return
    }
    const { payload: p, anchor: a } = n
    rows.set(id, {
      id,
      updated: n.updatedAt,
      revision: n.revision,
      text: [n.summary, p.title, p.word, p.text, n.page, a.q, a.exact, a.title]
        .join(' ')
        .toLowerCase(),
    })
  }
  async function build() {
    const keys = storage.getKeys ? await storage.getKeys() : Object.keys(await storage.get(null))
    const ids = keys.filter((k) => k.startsWith(REC))
    for (let start = 0; start < ids.length; start += 128) {
      const batch = await storage.get(ids.slice(start, start + 128))
      for (const n of Object.values(batch)) {
        // A live notification can race a cold rebuild after worker suspension.
        if (n && (!rows.has(n.id) || rows.get(n.id).revision < n.revision)) update(n.id, n)
      }
    }
  }
  async function search(query) {
    ready ??= build().catch((e) => {
      ready = null
      ordered = null
      rows.clear()
      throw e
    })
    await ready
    ordered ??= [...rows.values()].sort((a, b) => b.updated - a.updated)
    const needle = String(query || '')
      .trim()
      .toLowerCase()
    return ordered.filter((r) => !needle || r.text.includes(needle)).map((r) => r.id)
  }
  return { search, update }
}
