import { titleOf, cleanTitle, validTitle } from '../../data/title.js'
import { validWriting } from '../../data/writing.js'
export { titleOf }
// Content is independent of placement, disclosure state and the child records.
export const titleLimit = 160
export const initialPaper = (writing = true) =>
  writing ? { height: 150, writing: true } : { height: 340 }
export const summaryOf = (p) =>
  titleOf(p) ||
  p.text?.trim().slice(0, 110) ||
  (p.writing ? '随手记' : '段间留白 · ' + p.height + ' px')
export function validPaper(p) {
  return (
    Number.isInteger(p.height) &&
    p.height >= 150 &&
    p.height <= 8000 &&
    validTitle(p.title, titleLimit) &&
    validWriting(p)
  )
}
// Placement belongs to layout, never to the paper content.
function content({ position, ...fields }) {
  return fields
}
export function renamed(p, text) {
  const title = cleanTitle(text)
  const next = { ...content(p), title }
  if (!title) delete next.title
  return next
}
export function resized(p, delta, visible) {
  const from = delta > 0 ? visible : p.height
  const height = Math.max(150, Math.min(8000, Math.round(from + delta)))
  if ((delta > 0 && height <= visible) || height === p.height) return p
  return { ...content(p), height }
}
