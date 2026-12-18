// Store each edge once. Read edges in both directions, scoped to the current lecture.
export function ids(n) {
  const keys = n?.extensions?.relatedIds
  return Array.isArray(keys) ? keys.filter((k) => typeof k === 'string') : []
}
export function indexLinks(records) {
  const live = new Map(records.filter((n) => !n.deletedAt).map((n) => [n.id, n]))
  const graph = new Map()
  function connect(a, b) {
    if (!graph.has(a.id)) graph.set(a.id, new Set())
    graph.get(a.id).add(b)
  }
  for (const a of live.values())
    for (const key of ids(a)) {
      const b = live.get(key)
      if (b && b !== a && b.page === a.page) {
        connect(a, b)
        connect(b, a)
      }
    }
  return new Map(
    [...graph].map(([key, values]) => [key, [...values].sort((a, b) => a.id.localeCompare(b.id))]),
  )
}
export function neighbours(records, n) {
  return indexLinks(records).get(n.id) || []
}
