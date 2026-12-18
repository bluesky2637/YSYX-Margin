import test from 'node:test'
import assert from 'node:assert/strict'
import { collect, localDay } from './collect.js'
import { webpage, markdown } from './render.js'
import { unzipSync, strFromU8 } from 'fflate'
import { archive } from './zip.js'
import { merge } from '../../data/model.js'
const midnight = new Date(2026, 11, 15, 0, 0, 0, 0)
const n = (id, stamp, extra = {}) => ({
  id,
  kind: 'test',
  page: '/docs/unit.html',
  schemaVersion: 1,
  anchor: { type: 'block', head: 'unit', q: 'quote' },
  summary: 'Test',
  layout: { side: 'left', width: 300, dx: 0, dy: 0 },
  payload: { text: id },
  extensions: {},
  assetIds: [],
  deletedAt: 0,
  updatedAt: stamp,
  revision: 1,
  ...extra,
})
const api = { labelFor: (k) => k, journalEntry: (n) => n.payload, asset: async () => undefined }
test('local midnight, older records, hidden data and deletion', async () => {
  const a = +midnight,
    end = +new Date(2026, 11, 16)
  const rows = [
    n('late', a - 1),
    n('start', a),
    n('finish', end - 1),
    n('future', end),
    n('layout', a + 1, { contentAt: a - 1 }),
    n('deleted', a + 2, { deletedAt: a + 4 }),
  ]
  const book = await collect(rows, midnight, api)
  assert.equal(book.day, '2026-12-15')
  assert.deepEqual(
    book.pages[0].items.map((x) => x.text),
    ['start', 'finish'],
  )
  assert.equal((await collect([], midnight, api)).total, 0)
})
test('card layout and links preserve content timestamp; payload and attachment edits count', () => {
  const b = n('old', 1234)
  const moved = merge(b, b, {
    layout: { ...b.layout, collapsed: true },
    extensions: { relatedIds: ['x'] },
  }).after
  assert.equal(moved.contentAt, 1234)
  const current = merge(moved, moved, { payload: { text: 'new' } }).after
  assert.equal(localDay(new Date(current.contentAt)), localDay(new Date()))
  assert.equal(merge(b, b, { assetIds: ['file'] }).after.contentAt > 1234, true)
})
test('safe text, source, markdown fence, missing attachment warning', async () => {
  const text = '\x60\x60\x60\n</pre><script>hi</script>\n'
  const rows = [
    n('a', +midnight, { payload: { format: 'code', text, language: 'sv' } }),
    n('b', +midnight, { payload: { format: 'drawing' }, assetIds: ['missing'] }),
  ]
  const book = await collect(rows, midnight, api)
  assert.deepEqual(book.files, [['code/001.sv', text]])
  assert.deepEqual(book.missing, ['002'])
  assert.ok(!webpage(book, '').includes('<script>'))
  assert.match(markdown(book), /\x60{4}systemverilog/)
  assert.match(markdown(book), /附件无法读取/)
})
test('ZIP round trip, binary and names', async () => {
  const zip = archive([
    ['文件.md', '中文'],
    ['media/001.png', new Uint8Array([0, 1, 2])],
  ])
  const bytes = new DataView(await zip.arrayBuffer())
  const files = unzipSync(new Uint8Array(bytes.buffer))
  assert.equal(strFromU8(files['文件.md']), '中文')
  assert.deepEqual([...files['media/001.png']], [0, 1, 2])
  assert.equal(bytes.getUint32(0, true), 0x04034b50)
  assert.equal(bytes.getUint16(bytes.byteLength - 12, true), 2)
  assert.throws(() => archive([['../unsafe', 'x']]))
  assert.throws(() =>
    archive([
      ['same', 'x'],
      ['same', 'y'],
    ]),
  )
})
