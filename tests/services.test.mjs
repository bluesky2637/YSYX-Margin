import { cardPreview } from '../src/surfaces/card-preview.js'
import { folding } from '../src/app/folding.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { connectCard, clipboardInput, insertionSession } from '../src/app/creation.js'
import { creators, catalogue } from '../src/app/actions.js'
import { contributions } from '../src/app/contributions.js'
import { scope } from '../src/app/registry.js'
import { containsPoint } from '../src/surfaces/hit.js'
import { targets } from '../src/app/targets.js'
test('one resolved anchor per gesture and only the first item requests manual placement', async () => {
  let resolved = 0
  const save = insertionSession({ resolve: async () => ({ key: ++resolved }) }, 321, {
    current: () => true,
    place: (p, width) => ({ anchor: p.key, layout: { width, manual: true } }),
    add: async (body, where, asset) => ({ body, where, asset }),
  })
  assert.equal(resolved, 0)
  const [a, b] = await Promise.all([save('a', 'img'), save('b')])
  assert.equal(resolved, 1)
  assert.equal(a.asset, 'img')
  assert.deepEqual(a.where, { anchor: 1, layout: { width: 321, manual: true } })
  assert.deepEqual(b.where, { anchor: 1, layout: { width: 321, manual: false } })
})
test('changing chapters during placement blocks writes', async () => {
  let live = true
  const save = insertionSession(
    {
      resolve: async () => {
        live = false
      },
    },
    1,
    { current: () => live, place: assert.fail, add: assert.fail },
  )
  await assert.rejects(save({}), /页面或模块/)
})
test('a cancelled picker is lazy and an old picker cannot write after navigation', async () => {
  let key = 'a',
    save
  const card = connectCard(
    {
      create: (cb) => {
        save = cb
      },
      width: 209,
    },
    { current: () => true, locationKey: () => key, add: assert.fail, place: assert.fail },
  )
  card.create({ resolve: assert.fail })
  key = 'b'
  await assert.rejects(save({}), /页面或模块/)
})
test('clipboard guards distinguish files, ordinary text and explicit UI destinations', () => {
  const host = {},
    event = { target: host, clipboardData: { files: [], getData: () => 'abc' } }
  assert.equal(clipboardInput(event, { free: true }, host), undefined)
  assert.equal(clipboardInput(event, { free: false }, host), undefined)
  assert.deepEqual(clipboardInput(event, { free: true, block: {} }, host), {
    type: 'text',
    value: 'abc',
  })
  event.clipboardData.files = ['image']
  assert.deepEqual(clipboardInput(event, null, host), { type: 'files', value: ['image'] })
})
test('one sorted catalog for all creation surfaces', () => {
  const map = new Map(
    ['z', 'a', 'q'].map((id) => [id, { quickLabel: id, order: 10, create: () => id }]),
  )
  map.set('no-creator', { quickLabel: '不可创建' })
  const list = creators(map)
  assert.deepEqual(
    list.map((x) => x.label),
    ['a', 'q', 'z'],
  )
  assert.deepEqual(
    catalogue([], map).insert.map((x) => x.run),
    list.map((x) => x.create),
  )
})
test('selection commands register in either order and disappear with their own scope', () => {
  const r = contributions(),
    a = scope(),
    b = scope()
  const x = r.bind({ id: 'one' }, a)
  x.onSelection({ label: 'A', order: 9 })
  const y = r.bind({ id: 'two' }, b)
  y.onSelection({ label: 'B', order: 1 })
  assert.deepEqual(
    y.selectionActions().map((x) => x.label),
    ['B', 'A'],
  )
  a.stop()
  assert.deepEqual(
    y.selectionActions().map((x) => x.label),
    ['B'],
  )
  b.stop()
  assert.deepEqual(x.selectionActions(), [])
})
test('wrapped highlights use fragments and exclude whitespace between lines', () => {
  const range = {
    getClientRects: () => [
      { left: 12, right: 40, top: 1, bottom: 11 },
      { left: 0, right: 22, top: 14, bottom: 26 },
    ],
  }
  assert.equal(containsPoint(range, { clientX: 12, clientY: 1 }), true)
  assert.equal(containsPoint(range, { clientX: 8, clientY: 18 }), true)
  assert.equal(containsPoint(range, { clientX: 8, clientY: 5 }), false)
  assert.equal(containsPoint(range, { clientX: 14, clientY: 13 }), false)
})
test('related content inherits the same paper without storing screen coordinates', () => {
  const page = '/docs/one',
    n = { id: 's', page, layout: { layer: { id: 'paper' } } }
  const original = globalThis.location
  globalThis.location = { pathname: page }
  try {
    const service = targets({
      documentState: () => ({ site: { blocks: [{}] }, page, anchors: ['original'] }),
      layout: { btop: () => 0, placeAt: (p, w) => ({ p, w }) },
      get: () => n,
      blockIndex: () => 0,
      regions: () => ({ rect: (id) => (id === 'paper' ? {} : null) }),
    })
    assert.deepEqual(service.place(service.pointFor(n), 180), {
      p: { region: 'paper', auto: true },
      w: 180,
      extensions: { relatedIds: ['s'] },
    })
    n.deletedAt = 1
    assert.throws(() => service.place({ relatedTo: 's' }, 180), /原关联/)
  } finally {
    if (original) globalThis.location = original
    else delete globalThis.location
  }
})

test('fold only the requested record, re-read after edit, debounce repeated clicks', async () => {
  const child = { id: 'child', layout: { layer: { id: 'paper' }, collapsed: true } }
  const paper = { id: 'paper', layout: { width: 250 }, payload: { height: 660 } }
  const records = { paper, child }
  const writes = []
  const set = folding({
    get: (id) => records[id],
    finish: async () => {
      records.paper.layout.width = 281
      return true
    },
    update: async (n, patch) => {
      writes.push([n.id, patch])
      Object.assign(n, patch)
    },
  })
  await Promise.all([set('paper', true), set('paper', true)])
  await set('paper', true)
  assert.deepEqual(writes, [['paper', { layout: { width: 281, collapsed: true } }]])
  await set('paper', false)
  assert.equal(paper.payload.height, 660)
  assert.equal(child.layout.collapsed, true)
  assert.equal(writes.length, 2)
})
test('fold never hides an unsaved edit and can retry a failed write', async () => {
  let ok = false,
    attempts = 0
  const set = folding({
    get: (id) => ({ id, layout: {}, deletedAt: id === 'gone' ? 1 : 0 }),
    finish: async () => ok,
    update: async () => {
      if (!attempts++) throw Error('write failed')
    },
  })
  assert.equal(await set('paper', true), false)
  ok = true
  assert.equal(await set('gone', true), false)
  await assert.rejects(set('paper', true), /write failed/)
  assert.equal(await set('paper', true), true)
  assert.equal(attempts, 2)
})

function foldedNote(id) {
  return {
    n: { id, layout: { collapsed: true }, revision: 3 },
    box: {
      isConnected: true,
      getBoundingClientRect: () => ({ height: 31 }),
      contains: (target) => target === id,
    },
  }
}

test('rapid preview switches honor the latest request and never write a folded layout', async () => {
  const a = foldedNote('a')
  const b = foldedNote('b')
  const events = []
  const preview = cardPreview({
    finish: async () => true,
    paint: (r) => events.push([r.n.id, r.previewHeight]),
    relayout() {},
  })
  await preview.show(a)
  const stale = preview.dismiss()
  const latest = preview.show(b)
  assert.equal(await stale, false)
  assert.equal(await latest, true)
  assert.equal(preview.contains('b'), true)
  assert.deepEqual(events, [
    ['a', 31],
    ['a', undefined],
    ['b', 31],
  ])
  assert.deepEqual(a.n, foldedNote('a').n)
  assert.deepEqual(b.n, foldedNote('b').n)
  preview.forget(b)
  assert.equal(preview.active(), false)
  assert.equal(b.previewHeight, undefined)
})

test('pending preview cannot displace a draft on save failure, re-entry or navigation', async () => {
  const a = foldedNote('a')
  const b = foldedNote('b')
  let saved = true
  const preview = cardPreview({ finish: async () => saved, paint() {}, relayout() {} })
  await preview.show(a)
  saved = false
  assert.equal(await preview.show(b), false)
  assert.equal(await preview.dismiss(), false)
  saved = true
  const pending = preview.dismiss()
  preview.interact('a')
  assert.equal(await pending, false)
  assert.equal(preview.contains('a'), true)
  const switchCard = preview.show(b)
  b.box.isConnected = false
  assert.equal(await switchCard, false)
  assert.equal(preview.contains('a'), true)
  const delayed = preview.dismiss()
  preview.forget(a)
  assert.equal(await delayed, false)
  assert.equal(preview.active(), false)
})

test('temporary double-clicks stay out of storage, including whitespace and position changes', async () => {
  const { blankNotes } = await import('../src/app/blank-notes.js')
  const drafts = blankNotes({ map: new Map(), commit: assert.fail }, () => {})
  const draft = drafts.stage({ id: 'a', payload: { text: '' }, layout: {} })
  await drafts.write(draft, { layout: { width: 310 } })
  await drafts.write(draft, { payload: { text: '  ', doc: { content: [{ type: 'paragraph' }] } } })
  assert.equal(drafts.visible()[0].layout.width, 310)
  assert.equal(drafts.discard(draft.id), true)
  assert.equal(drafts.active(), false)
})

test('title, code, picture or text commits once, even if initial save fails and is retried', async () => {
  const { blankNotes } = await import('../src/app/blank-notes.js')
  for (const payload of [
    { title: 'MMIO' },
    { text: '访存' },
    { doc: { content: [{ type: 'image' }] } },
    { doc: { content: [{ type: 'codeBlock' }] } },
  ]) {
    let attempts = 0
    const store = {
      map: new Map(),
      async commit({ op, note }) {
        assert.equal(op, 'create')
        if (++attempts === 1) throw Error('write failed')
        const published = { ...note, revision: 1 }
        store.map.set(note.id, published)
        return published
      },
    }
    const drafts = blankNotes(store, () => {})
    const draft = drafts.stage({ id: 'x', payload: { text: '' } })
    await assert.rejects(drafts.write(draft, { payload }), /write failed/)
    assert.equal(drafts.active(), true)
    const saved = await drafts.write(draft, { payload })
    assert.equal(saved.id, draft.id)
    assert.equal(drafts.discard('x'), false)
    assert.equal(drafts.visible().length, 0)
    assert.deepEqual(store.map.get('x').payload, payload)
  }
})

test('related cards of a page note never request a nearby block', () => {
  const page = '/docs/d/5.html'
  const parent = { id: 'n', anchor: { type: 'page' }, page, layout: { dy: 778, side: 'left' } }
  const original = globalThis.location
  globalThis.location = { pathname: page }
  try {
    const service = targets({
      documentState: () => ({ site: { blocks: [] }, page }),
      get: () => parent,
      blockIndex: assert.fail,
      regions: () => null,
      layout: {
        placeAt: (p) => {
          assert.equal(p.independent, true)
          return { anchor: parent.anchor, layout: {} }
        },
      },
    })
    const result = service.place(service.pointFor(parent), 210)
    assert.deepEqual(result.layout, parent.layout)
    assert.deepEqual(result.extensions.relatedIds, [parent.id])
    assert.equal(result.anchor.type, 'page')
  } finally {
    if (original) globalThis.location = original
    else delete globalThis.location
  }
})
