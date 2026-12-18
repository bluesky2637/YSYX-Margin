import { diffChars } from 'diff'

// Compare the snapshot to today's text on demand, without rendering imported HTML.
export function versionChanges(before, after) {
  const text = ({ payload: p }) => [p.title || p.word, p.text].filter(Boolean).join('\n')
  const prev = text(before),
    next = text(after)
  const attachments = JSON.stringify(before.assetIds) !== JSON.stringify(after.assetIds)
  if (prev === next) return { attachments, parts: [] }
  const parts =
    prev.length + next.length < 120000 &&
    diffChars(prev, next, { timeout: 45, maxEditLength: 1500 })
  return {
    attachments,
    parts: parts || [
      { removed: true, value: prev },
      { added: true, value: next },
    ],
  }
}
