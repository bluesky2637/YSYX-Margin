// A local anchor is never added to the cross-page term dictionary. Share one
// short underline per paragraph and keep a real word hit intact if it overlaps.
export function localEntries(c, items) {
  const grouped = new Map()
  const prefs = c.display()
  for (const [i, id] of items) {
    const n = c.get(id)
    if (!n || !n.revision || n.deletedAt || n.page !== location.pathname) continue
    // Keep page notes in the compact hit list for real title hits, never the paragraph fallback.
    if (i == null || n.anchor.type === 'page' || (n.kind === 'ink' && n.extensions?.quote)) continue
    if (
      (n.kind === 'text' && prefs.text === 'no') ||
      (n.kind === 'vocabulary' && prefs.words === 'no') ||
      (n.kind === 'code' && prefs.code === 'no')
    )
      continue
    if (!grouped.has(i)) grouped.set(i, [])
    grouped.get(i).push({
      id,
      kind: n.kind,
      word: '本段笔记',
      noteTitle: n.payload.title || n.payload.word,
      text: n.payload.text || n.summary,
      page: n.page,
      title: n.anchor.title || '本页',
      created: n.createdAt ?? n.updatedAt,
      revision: n.revision,
      local: true,
    })
  }
  return grouped
}

export function markLocal(root, notes, byNode, groups, lines, skip) {
  if (!root?.isConnected || root.closest(skip)) return
  const seen = new Set()
  let fallback, free
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement.closest(skip + ',a')) continue
    const hits = byNode.get(node) || []
    for (const hit of hits) {
      fallback ??= hit
      for (const n of groups.get(hit.key) || []) {
        seen.add(n.id)
        for (const code of n.codes || []) seen.add(code.id)
      }
    }
    if (free) continue
    // Find the first unmarked run without splitting an English identifier.
    for (const m of node.data.matchAll(/[\p{Script=Han}]{1,6}|[A-Za-z0-9_]+|[\p{L}\p{N}]{1,6}/gu)) {
      const start = m.index,
        end = start + m[0].length
      if (
        hits.some(
          ({ range: r }) =>
            (r.startContainer !== node || r.startOffset < end) &&
            (r.endContainer !== node || r.endOffset > start),
        )
      )
        continue
      free = { node, start, end }
      break
    }
  }
  const extra = notes.filter((n) => !seen.has(n.id)).sort((a, b) => b.created - a.created)
  if (!extra.length) return
  if (!free) {
    if (fallback) fallback.extra = extra
    return
  }
  const { node, start, end } = free
  const range = new Range()
  range.setStart(node, start)
  range.setEnd(node, end)
  lines.add(range)
  if (!byNode.has(node)) byNode.set(node, [])
  byNode.get(node).push({ range, extra })
}
