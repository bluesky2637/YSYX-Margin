import { blockSnapshot } from './blocks.js'
function hash(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}
export function describe(blocks, raw = blocks.map((b) => b.textContent)) {
  let head = ''
  const info = raw.map((s, i) => {
    const ref = blockSnapshot(blocks[i])
    if (ref?.anchorInfo && ref.text === s) return ref.anchorInfo
    const text = s.replace(/\s+/g, ' ').trim()
    const value = { text, hash: hash(text) }
    if (ref && ref.text === s) ref.anchorInfo = value
    return value
  })
  const text = info.map((v) => v.text)
  return blocks.map((b, i) => {
    if (/^H[1-6]$/.test(b.tagName)) head = b.id || text[i].slice(0, 180)
    return {
      type: 'block',
      head,
      q: text[i].slice(0, 180),
      hash: info[i].hash,
      prev: text[i - 1]?.slice(0, 90) || '',
      next: text[i + 1]?.slice(0, 90) || '',
      title: text[0].slice(0, 120),
    }
  })
}
// Page notes have coordinates but no quotation, nearby text or paragraph identity.
export function pageAnchor() {
  return { type: 'page', head: '', q: '', title: '' }
}
const positions = new WeakMap()
export function locate(anchors, a) {
  if (a.type === 'page') return -1
  let index = positions.get(anchors)
  if (!index) {
    index = new Map()
    anchors.forEach((p, i) => {
      if (!index.has(p.hash)) index.set(p.hash, [])
      index.get(p.hash).push(i)
    })
    positions.set(anchors, index)
  }
  const ids = (index.get(a.hash) || []).filter(
    (i) => anchors[i].head === a.head && anchors[i].q === a.q,
  )
  if (ids.length === 1) return ids[0]
  const refined = ids.filter((i) => anchors[i].prev === a.prev && anchors[i].next === a.next)
  return refined.length === 1 ? refined[0] : -1
}
// DOM Range offsets count UTF-16 units. Use textContent consistently, even for inline code.
function offset(b, node, idx) {
  const r = document.createRange()
  r.selectNodeContents(b)
  r.setEnd(node, idx)
  return r.toString().length
}
function pos(b, num, end = false) {
  const walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT)
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (num < t.length || (end && num === t.length)) return [t, num]
    num -= t.length
  }
  return [b, b.childNodes.length]
}
export function anchorService(blocks, anchors, data = blocks.map((b) => b.textContent)) {
  const starts = []
  let at = 0
  for (const s of data) {
    starts.push(at)
    at += s.length + 1
  }
  const text = data.join('\n')
  function pick() {
    const sel = window.getSelection()
    if (!sel?.rangeCount || sel.isCollapsed) return null
    return fromRange(sel.getRangeAt(0))
  }
  function fromRange(r) {
    if (!r || r.collapsed) return null
    const i = blocks.findIndex((b) => b.contains(r.startContainer)),
      j = blocks.findIndex((b) => b.contains(r.endContainer))
    if (i < 0 || j < 0) return null
    let lo = starts[i] + offset(blocks[i], r.startContainer, r.startOffset),
      hi = starts[j] + offset(blocks[j], r.endContainer, r.endOffset)
    while (lo < hi && /\s/.test(text[lo])) lo++
    while (hi > lo && /\s/.test(text[hi - 1])) hi--
    if (lo >= hi || hi - lo > 24000) return null
    const a = starts.findLastIndex((x) => x <= lo),
      z = starts.findLastIndex((x) => x < hi)
    return {
      ...anchors[a],
      type: 'range',
      end: anchors[z],
      offset: lo - starts[a],
      exact: text.slice(lo, hi),
      prefix: text.slice(Math.max(0, lo - 40), lo),
      suffix: text.slice(hi, hi + 40),
    }
  }
  const found = new WeakMap()
  function find(a) {
    if (!a) return null
    if (!found.has(a)) found.set(a, resolve(a))
    return found.get(a)?.cloneRange() ?? null
  }
  function resolve(a) {
    if (!a?.exact) return null
    const i = locate(anchors, a)
    let lo = i < 0 ? -1 : starts[i] + a.offset
    if (lo < 0 || !text.startsWith(a.exact, lo) || locate(anchors, a.end) < 0) {
      const candidates = []
      for (let x = text.indexOf(a.exact); x >= 0; x = text.indexOf(a.exact, x + 1)) {
        const start = starts.findLastIndex((n) => n <= x),
          end = starts.findLastIndex((n) => n < x + a.exact.length)
        if (anchors[start]?.head === a.head && anchors[end]?.head === a.end.head) candidates.push(x)
      }
      const refined = candidates.filter(
        (x) =>
          text.slice(Math.max(0, x - 40), x) === a.prefix &&
          text.slice(x + a.exact.length, x + a.exact.length + 40) === a.suffix,
      )
      lo =
        refined.length === 1
          ? refined[0]
          : candidates.length === 1 && a.exact.length >= 8
            ? candidates[0]
            : -1
    }
    if (lo < 0) return null
    const hi = lo + a.exact.length,
      start = starts.findLastIndex((n) => n <= lo),
      end = starts.findLastIndex((n) => n < hi)
    if (start < 0 || end < start) return null
    const range = document.createRange()
    range.setStart(...pos(blocks[start], lo - starts[start]))
    range.setEnd(...pos(blocks[end], hi - starts[end], true))
    return range
  }
  return { pick, find, fromRange }
}
