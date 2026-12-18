import { indexLinks } from '../../data/links.js'
import { drawing } from '../../data/strokes.js'
const pad = (n) => String(n).padStart(2, '0')
export const localDay = (date) =>
  [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
const clock = (date) => pad(date.getHours()) + ':' + pad(date.getMinutes())
const extensions = {
  c: 'c',
  cpp: 'cpp',
  verilog: 'v',
  sv: 'sv',
  riscv: 'S',
  python: 'py',
  bash: 'sh',
  makefile: 'mk',
  plain: 'txt',
}
export function sourceType(lang, text, detect) {
  const k = lang === 'auto' ? detect?.(text) : lang
  return Object.hasOwn(extensions, k) ? k : 'plain'
}
function image(data) {
  const m =
    typeof data === 'string' && data.match(/^data:image\/(png|jpeg|webp|avif|gif|bmp);base64,/i)
  if (!m) throw Error('图片附件缺失或格式不支持')
  const bin = atob(data.slice(m[0].length))
  if (!bin.length) throw Error('图片为空')
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return { suffix: m[1].toLowerCase(), bytes }
}
export async function collect(records, date, api) {
  const day = localDay(date),
    files = [],
    pages = new Map(),
    rows = [],
    counts = new Map(),
    numbers = new Map()
  const live = new Map(records.filter((n) => !n.deletedAt).map((n) => [n.id, n]))
  const graph = indexLinks(records)
  const stamp = (n) => n.contentAt ?? n.updatedAt
  const notes = [...live.values()]
    .filter((n) => localDay(new Date(stamp(n))) === day)
    .sort((a, b) => stamp(a) - stamp(b) || a.id.localeCompare(b.id))
  const missing = []
  for (const n of notes) {
    const view = api.journalEntry(n)
    if (!view) continue
    const num = String(rows.length + 1).padStart(3, '0')
    const group = pages.get(n.page) || {
      title: String(n.anchor.title || n.page).replace(/^#+\s*/, ''),
      page: n.page,
      items: [],
    }
    pages.set(n.page, group)
    const linked = [...(graph.get(n.id) || [])]
    const quote =
      n.extensions?.quote?.exact ||
      linked.find((v) => v.anchor.type === 'range')?.anchor.exact ||
      n.anchor.q
    const label = api.labelFor(n.kind)
    const row = {
      ...view,
      num,
      label,
      time: clock(new Date(stamp(n))),
      source: 'https://ysyx.oscc.cc' + n.page + '#ysyx-note-' + n.id,
      quote: view.format === 'highlight' ? '' : view.context || quote,
      peers: linked.map((v) => v.id),
      status: api.status?.(n),
      conflict: n.conflict,
    }
    numbers.set(n.id, num)
    counts.set(label, (counts.get(label) || 0) + 1)
    if (view.rich) {
      row.detect = api.detect
      row.images = []
      for (const [index, pic] of view.pictures.entries()) {
        const name = pic.name || '插图'
        try {
          const media = image(await api.asset(n.assetIds[index]))
          const path = 'media/' + num + '-' + (index + 1) + '.' + media.suffix
          files.push([path, media.bytes])
          row.images.push({ path, name })
        } catch {
          missing.push(num)
          row.images.push({ name })
        }
      }
    }
    if (view.format === 'code') {
      row.language = sourceType(view.language, view.text, api.detect)
      row.path = 'code/' + num + '.' + extensions[row.language]
      files.push([row.path, view.text])
    }
    if (view.format === 'image' || view.format === 'drawing') {
      try {
        const data = await api.asset(n.assetIds[0])
        const media =
          view.format === 'drawing' ? { suffix: 'svg', bytes: drawing(data) } : image(data)
        row.path = 'media/' + num + '.' + media.suffix
        files.push([row.path, media.bytes])
      } catch {
        missing.push(num)
        row.error = '附件无法读取，请检查原笔记'
      }
    }
    group.items.push(row)
    rows.push(row)
  }
  for (const row of rows) row.peers = row.peers.map((id) => numbers.get(id)).filter(Boolean)
  return { day, files, pages: [...pages.values()], total: rows.length, counts, missing }
}
