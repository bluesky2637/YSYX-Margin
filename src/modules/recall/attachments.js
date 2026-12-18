import { indexLinks } from '../../data/links.js'
// A snippet belongs to its explicit source. Never infer links from a nearby card.
export function attachCodes(terms, live, term, key) {
  const graph = indexLinks(live)

  function codeFor(id) {
    return (graph.get(id) || [])
      .filter((n) => n.kind === 'code' && typeof n.payload?.text === 'string')
      .map((n) => ({ id: n.id, text: n.payload.text, revision: n.revision }))
  }
  for (const n of live) {
    if (n.kind !== 'highlight' || !term(n.anchor?.exact)) continue
    const codes = codeFor(n.id)
    if (!codes.length) continue
    const k = key(n.anchor.exact)
    if (!terms.has(k)) terms.set(k, [])
    terms
      .get(k)
      .push({
        id: n.id,
        word: term(n.anchor.exact),
        kind: 'highlight',
        page: n.page,
        title: n.anchor.title || n.page,
        text: '',
        context: n.anchor.q,
        created: n.createdAt ?? n.updatedAt,
        updated: n.updatedAt,
        revision: n.revision,
        codes,
      })
  }
  for (const group of terms.values())
    for (const item of group) {
      if (item.codes) continue
      const codes = codeFor(item.id)
      if (codes.length) item.codes = codes
    }
}
