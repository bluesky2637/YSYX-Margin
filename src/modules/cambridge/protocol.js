export function lookupURL(word) {
  return (
    'https://dictionary.cambridge.org/search/english-chinese-simplified/direct/?q=' +
    encodeURIComponent(word)
  )
}
export function cleanSelection(raw) {
  if (typeof raw !== 'string') return ''
  const text = raw.replace(/\s+/g, ' ').trim()
  return text.length <= 360 ? text : ''
}
export function matchesCard(n, word, page) {
  return (
    !!n && !n.deletedAt && n.kind === 'vocabulary' && n.page === page && n.payload?.word === word
  )
}
