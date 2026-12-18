import { indexLinks } from '../../data/links.js'
import { titleOf } from '../../data/title.js'
import { hasWriting } from '../../data/writing.js'
import { attachCodes } from './attachments.js'
export const prefKey = 'margin7:recall-enabled'
export function term(raw) {
  if (typeof raw !== 'string') return ''
  const word = raw.trim().replace(/\s+/g, ' ')
  return word.length >= 2 &&
    word.length <= 64 &&
    /[A-Za-z\u3400-\u9fff]/.test(word) &&
    !/[。！？；\n]/.test(raw)
    ? word
    : ''
}
export const key = (s) =>
  s
    .replace(/[A-Z]/g, (v) => v.toLowerCase())
    .replace(/\s+/g, ' ')
    .trim()
// Only intentionally created vocabulary/definition records cross the site boundary.
export function collect(
  records,
  {
    includeText = false,
    textMatch = 'prefer',
    linkedText = true,
    vocabulary = true,
    wordContext = false,
    includeCode = false,
  } = {},
) {
  const terms = new Map()
  const live = records.filter(
    (n) => !n.deletedAt && n.schemaVersion === 1 && n.page?.startsWith('/docs/'),
  )
  const put = (n, word, context, named = false) => {
    word = named ? word.replace(/\s+/g, ' ') : term(word)
    if (!word || typeof n.payload?.text !== 'string') return
    const k = key(word)
    if (!terms.has(k)) terms.set(k, [])
    const group = terms.get(k)
    if (!group.some((t) => t.id === n.id))
      group.push({
        id: n.id,
        kind: n.kind,
        word,
        ...(n.kind === 'text' ? { noteTitle: titleOf(n.payload) } : {}),
        ...(n.anchor.type === 'page' ? { independent: true } : {}),
        text: n.payload.text,
        context: typeof context === 'string' ? context : '',
        page: n.page,
        title: n.anchor.title || n.page,
        created: n.createdAt ?? n.contentAt ?? n.updatedAt,
        updated: n.contentAt ?? n.updatedAt,
        revision: n.revision,
      })
  }
  for (const n of live)
    if (n.kind === 'recall' || (vocabulary && n.kind === 'vocabulary'))
      put(n, n.payload.word, n.kind === 'vocabulary' && !wordContext ? '' : n.payload.context)
  if (includeText) {
    // Titles are explicit keys. A generated summary or the body is never a key.
    // A note created in the margin needs no highlight or relation to match.
    const graph = linkedText ? indexLinks(live) : new Map()
    for (const note of live) {
      if (note.kind !== 'text') continue
      const name = titleOf(note.payload)
      if (note.anchor.type === 'page') {
        if (name && textMatch !== 'selection') put(note, name, '', true)
        continue
      }
      const marks = (graph.get(note.id) || []).filter((n) => n.kind === 'highlight')
      if (name && textMatch !== 'selection') put(note, name, marks[0]?.anchor.q, true)
      if (textMatch === 'title' || (textMatch === 'prefer' && name)) continue
      if (!hasWriting(note.payload) && !name) continue
      for (const mark of marks) put(note, mark.anchor.exact, mark.anchor.q)
    }
  }
  if (includeCode) attachCodes(terms, live, term, key)
  for (const group of terms.values()) group.sort((a, b) => b.created - a.created)
  return terms
}
// Longest match wins. English identifiers respect boundaries even in Chinese prose.
const ascii = (c) => !!c && /[A-Za-z0-9_]/.test(c)
export function matcher(terms) {
  const root = new Map()
  for (const k of terms.keys()) {
    let node = root
    for (let i = 0; i < k.length; i++) {
      if (!node.has(k[i])) node.set(k[i], new Map())
      node = node.get(k[i])
    }
    node.key = k
  }
  return function scan(text) {
    const s = text.replace(/[A-Z]/g, (c) => c.toLowerCase()),
      matches = []
    for (let i = 0; i < s.length; i++) {
      if (ascii(s[i]) && ascii(s[i - 1])) continue
      let node = root,
        best
      for (let j = i; j < s.length; ) {
        let ch = s[j++]
        if (/\s/.test(ch)) {
          ch = ' '
          while (j < s.length && /\s/.test(s[j])) j++
        }
        node = node.get(ch)
        if (!node) break
        if (node.key && !(ascii(s[j - 1]) && ascii(s[j])))
          best = { start: i, end: j, key: node.key }
      }
      if (best) {
        matches.push(best)
        i = best.end - 1
      }
    }
    return matches
  }
}
