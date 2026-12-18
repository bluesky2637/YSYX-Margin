// Titles are optional plain text. A missing field and an empty value read alike.
export function titleOf(payload) {
  return typeof payload.title === 'string' ? payload.title.trim() : ''
}
export function cleanTitle(value) {
  return value.replace(/[\r\n]+/g, ' ').trim()
}
export function validTitle(title, limit) {
  return (
    title === undefined ||
    (typeof title === 'string' && title.length <= limit && !/[\r\n]/.test(title))
  )
}
