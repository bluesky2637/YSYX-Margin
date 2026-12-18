import { test } from 'node:test'
import assert from 'node:assert/strict'
import { merge, fields, validate } from '../src/data/model.js'
import { Registry, order } from '../src/app/registry.js'
import { describe, locate, pageAnchor } from '../src/anchors/anchors.js'
const base = {
  id: 'note1',
  page: '/docs/2407/d/5.html',
  kind: 'newKind',
  schemaVersion: 1,
  revision: 1,
  updatedAt: 1234,
  anchor: { type: 'block', head: 'h', q: 'example' },
  summary: 'first',
  assetIds: [],
  extensions: {},
  layout: { width: 220, side: 'right', dx: 0, dy: 0 },
  payload: { text: 'first' },
  deletedAt: 0,
}
test('unknown local type is preserved', () => assert.deepEqual(validate(base), base))
test('changes to unrelated fields survive stale tabs', () => {
  const n = merge(base, base, { payload: { text: 'new' } }).after
  assert.equal(merge(n, base, { layout: { ...base.layout, width: 440 } }).after.payload.text, 'new')
  assert.throws(() => merge(n, base, { deletedAt: 200 }))
})
test('two edits do not overwrite each other', () => {
  const a = merge(base, base, { payload: { text: 'A' } }).after
  const b = merge(a, base, { payload: { text: 'B' } })
  assert(b.fork)
  assert.notEqual(b.after.id, a.id)
  assert.equal(a.payload.text, 'A')
  assert.equal(b.after.payload.text, 'B')
  assert.throws(() => merge(a, base, { payload: { text: 'C' } }, true))
})
test('disabled dependencies, cycle, duplicate, partial initialization and cleanup', () => {
  const ok = { id: 'ok', activate() {} }
  assert.throws(() => order([ok, ok]))
  assert.throws(() =>
    order([
      { id: 'a', requires: ['b'] },
      { id: 'b', requires: ['a'] },
    ]),
  )
  let count = 0
  const r = new Registry(
    [
      ok,
      {
        id: 'broken',
        activate(c) {
          count++
          c.add(() => count--)
          throw Error()
        },
      },
      { id: 'dep', requires: ['missing'], activate() {} },
      {
        id: 'independent',
        optional: ['missing'],
        activate(c) {
          count++
          c.add(() => count--)
        },
      },
    ],
    (m, s) => s,
  )
  for (let i = 0; i < 10; i++) {
    r.run([])
    assert.equal(count, 1)
    assert.equal(r.live.size, 2)
    r.run(['independent'])
    assert.equal(count, 0)
  }
  assert(r.errors.has('dep'))
  assert(r.errors.has('broken'))
  r.stop()
})
test('duplicate phrases fail closed when both contexts match', () => {
  const blocks = ['heading', 'q', 'q', 'q', 'q', 'q', 'q'].map((textContent, i) => ({
    textContent,
    tagName: i ? 'P' : 'H1',
  }))
  const a = describe(blocks)
  assert.equal(locate(a, a[3]), -1)
  assert.equal(locate(a, a[1]), 1)
})
test('serialized writes share neither history nor binary payloads', async () => {
  let receive,
    store = {},
    writes = []
  globalThis.chrome = {
    storage: {
      local: {
        async get(keys) {
          await new Promise((r) => setTimeout(r, 1))
          return Object.fromEntries(
            keys.filter((k) => k in store).map((k) => [k, structuredClone(store[k])]),
          )
        },
        async set(d) {
          writes.push(Object.keys(d))
          Object.assign(store, structuredClone(d))
        },
      },
    },
    runtime: { id: 'fake', onMessage: { addListener: (fn) => (receive = fn) } },
  }
  await import('../src/background/worker.js')
  const message = (m) =>
    new Promise((ok, no) =>
      receive(m, { id: 'fake', url: 'https://ysyx.oscc.cc/docs/2407/d/5.html' }, (r) =>
        r.error ? no(Error(r.error)) : ok(r.data),
      ),
    )
  const n = (await message({ op: 'create', note: { ...base }, asset: 'media sample' })).after
  const patch = (b, text) => message({ op: 'patch', base: b, patch: { payload: { text } } })
  const [a, b] = await Promise.all([patch(n, 'new'), patch(n, 'other')])
  assert(b.fork)
  assert.equal(a.after.payload.text, 'new')
  let v = a.after
  for (let i = 0; i < 14; i++) v = (await patch(v, 'update' + i)).after
  assert.equal(store['margin7:h:note1'].length, 10)
  assert.equal(writes.filter((list) => list.some((k) => k.startsWith('margin7:a:'))).length, 1)
})
import { contributions } from '../src/app/contributions.js'
import { trashService } from '../src/app/trash.js'
import { scope as lifetime } from '../src/app/registry.js'
test('activation owns all contributions and duplicate registrations never replace siblings', () => {
  const r = contributions(),
    a = lifetime(),
    b = lifetime()
  const x = r.bind({ id: 'one' }, a),
    y = r.bind({ id: 'two' }, b)
  x.command({ id: 'quick' })
  x.input('click', () => {})
  x.provide('advice', 1)
  x.refresh(() => {})
  x.card({})
  y.command({ id: 'quick' })
  assert.throws(() => y.provide('advice', 2))
  assert.throws(() => x.command({ id: 'quick' }))
  assert.equal(y.use('advice'), 1)
  a.stop()
  assert.deepEqual(
    r.commands.map((x) => x.id),
    ['two.quick'],
  )
  assert.equal(r.inputs.length + r.cap.size + r.hooks.length + r.cards.size, 0)
  b.stop()
  assert.equal(r.commands.length, 0)
})
test('trash is revision-specific, idempotent during save and recoverable from the returned revision', async () => {
  const original = { ...base, deletedAt: 0 },
    records = new Map([
      [base.id, original],
      ['peer', { ...original, id: 'peer' }],
    ])
  let undo,
    writes = 0
  const service = trashService({
    get: (id) => records.get(id),
    clock: () => 999,
    notify: (message, action) => {
      if (action) undo = action.run
    },
    patch: async (n, edit) => {
      writes++
      const after = { ...n, ...edit, revision: n.revision + 1 }
      records.set(n.id, after)
      return after
    },
  })
  const [removed] = await Promise.all([
    service.remove(original, '记录'),
    service.remove(original, '记录'),
  ])
  assert.equal(removed.deletedAt, 999)
  assert.equal(writes, 1)
  assert.equal(records.get('peer').deletedAt, 0)
  await undo()
  assert.equal(records.get(base.id).deletedAt, 0)
  await service.remove(original, '记录')
  await undo()
  assert.equal(writes, 2)
})
import { validHeight, resizeHeight } from '../src/data/viewport.js'
test('viewport: top and bottom corners use opposite signs and share limits with storage', () => {
  for (const side of ['ne', 'nw']) assert.equal(resizeHeight(120, -30, side, {}), 150)
  for (const side of ['se', 'sw', 's']) assert.equal(resizeHeight(120, -30, side, {}), 90)
  assert.equal(resizeHeight(100, -120, 's', { min: 72 }), 72)
  assert.equal(resizeHeight(100, -120, 's', {}), 44)
  assert.equal(resizeHeight(120, 2900, 's', {}), 2400)
  for (const n of [44, 72, 160, 2400]) assert.ok(validHeight(n))
  for (const n of [43, NaN, -1, Infinity, 2401, '44']) assert.ok(!validHeight(n))
})
test('viewport: height updates preserve quote, manual placement and content timestamp', () => {
  const n = {
    ...base,
    kind: 'text',
    contentAt: 490,
    extensions: { relatedIds: ['abc'] },
    layout: { ...base.layout, manual: true },
  }
  const resized = merge(n, n, { layout: { ...n.layout, viewportHeight: 44 } }).after
  assert.equal(resized.contentAt, 490)
  assert.deepEqual(resized.extensions, n.extensions)
  assert.deepEqual(resized.layout, { ...n.layout, viewportHeight: 44 })
  assert.equal(
    merge(resized, resized, { layout: { ...resized.layout, viewportHeight: null } }).after.layout
      .viewportHeight,
    null,
  )
})

test('page anchors round-trip without any quoted text and never resolve to a paragraph', () => {
  const note = { ...base, anchor: pageAnchor() }
  assert.deepEqual(validate(JSON.parse(JSON.stringify(note))), note)
  assert.equal(locate([{ ...pageAnchor(), type: 'block' }], note.anchor), -1)
  for (const field of ['q', 'hash', 'title', 'prev', 'head', 'next', 'exact'])
    assert.throws(() => validate({ ...note, anchor: { ...note.anchor, [field]: 'old text' } }))
  const detached = merge(base, base, { anchor: pageAnchor() }).after
  assert.deepEqual(detached.payload, base.payload)
  assert.deepEqual(detached.anchor, note.anchor)
})

import {versionChanges} from '../src/data/compare.js'
test('历史对比保留中文、代码、标题和附件变更',()=>{
 const a={payload:{title:'访存',text:'读内存\nint x;'},assetIds:['first']}
 const b={payload:{title:'访存',text:'写内存\nint x;'},assetIds:['second']}
 const {parts,attachments}=versionChanges(a,b)
 assert.equal(attachments,true)
 assert.equal(parts.filter(p=>!p.added).map(p=>p.value).join(''),'访存\n读内存\nint x;')
 assert.equal(parts.filter(p=>!p.removed).map(p=>p.value).join(''),'访存\n写内存\nint x;')
 assert.deepEqual(versionChanges(a,a),{attachments:false,parts:[]})
})
