import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogue, matching, destination } from '../src/app/actions.js'
import { pushUndo } from '../src/data/history.js'
test('fifty extra commands do not expand the dock or disappear', () => {
  const cmds = Array.from({ length: 50 }, (_, i) => ({
    id: 'act.' + i,
    order: i,
    group: 'primary',
    label: '命令 ' + i,
  }))
  const cards = new Map([['code', { create() {}, quickLabel: '代码', keywords: '源码' }]])
  const v = catalogue(cmds, cards)
  assert.equal(v.primary.length, 2)
  assert.equal(v.rest.length, 48)
  assert.equal(v.insert.length, 1)
  assert.equal(matching(v.all, '源码')[0].id, 'code.create')
  assert.equal(matching(v.all, '命令 31')[0].id, 'act.31')
})
test('explicit paste targets win over the last mouse position', () => {
  const ctx = { panel: 1, selection: 2, menu: 3, point: 4 }
  for (const k in ctx) {
    assert.equal(destination(ctx), ctx[k])
    ctx[k] = null
  }
})
test('editing sessions coalesce only continuous revisions for one card', () => {
  const s = [],
    session = {}
  function save(revision, group, id = '1') {
    pushUndo(s, { id, revision, from: { v: revision - 1 }, to: { v: revision } }, group)
  }
  save(2, session)
  save(3, session)
  save(4, session)
  assert.equal(s.length, 1)
  assert.equal(s[0].from.v, 1)
  assert.equal(s[0].to.v, 4)
  save(7, session)
  save(8, {})
  save(9, session, '2')
  assert.equal(s.length, 4)
})
test('one optional shortcut, overflow and unpinned commands stay discoverable', () => {
  let active = true
  const cmds = [
    { group: 'more', id: 'a', order: 15, pinned: () => active },
    { group: 'more', id: 'b', order: 17, pinned: () => true },
    { group: 'primary', order: 10, id: 'c' },
    { group: 'primary', order: 20, id: 'd' },
  ]
  const menu = () => catalogue(cmds, new Map())
  assert.deepEqual(
    menu().primary.map((x) => x.id),
    ['c', 'a', 'd'],
  )
  assert.deepEqual(
    menu().rest.map((x) => x.id),
    ['b'],
  )
  active = false
  assert.deepEqual(
    menu().primary.map((x) => x.id),
    ['c', 'b', 'd'],
  )
  assert.deepEqual(
    menu().rest.map((x) => x.id),
    ['a'],
  )
})

import { dockOffset, writingScroll, overlaps } from '../src/surfaces/clearance.js'
const home = { left: 472, right: 802, top: 575, bottom: 623, width: 330, height: 48 }
const fold = { left: 670, right: 746, top: 573, bottom: 599 }
test('resume leaves space under the footer as well as the text cursor', () => {
  const caret = { top: 525, bottom: 544 }
  const tail = { left: 75, right: 745, top: 569, bottom: 602 }
  const dy = writingScroll(caret, tail, home, 61, 640)
  assert.equal(dy, 39)
  assert.equal(writingScroll(caret, { ...tail, right: 450 }, home, 61, 640), 0)
  assert.equal(writingScroll(caret, { ...tail, bottom: 1900 }, home, 61, 640), 0)
  assert.equal(writingScroll({ top: 46, bottom: 66 }, tail, home, 61, 640), -15)
})
test('a wrapped toolbar reserves its actual height and never scrolls past the cursor', () => {
  const tail = { left: 5, right: 355, bottom: 605 }
  const caret = { top: 528, bottom: 548 }
  const tall = { ...home, left: 20, top: 527, height: 96 }
  assert.equal(writingScroll(caret, tail, tall, 61, 640), 90)
  assert.ok(writingScroll(caret, tail, tall, 510, 640) <= 18)
  assert.equal(writingScroll(caret, tail, tall, 540, 510), 0)
})
test('dock moves horizontally into a gap and returns to its own anchor', () => {
  const saved = { left: 60, right: 155, top: 575, bottom: 600 }
  assert.equal(overlaps(home, fold), true)
  assert.deepEqual(dockOffset(home, [saved, fold]), { x: -140, y: 0 })
  assert.deepEqual(dockOffset(home, [fold, saved]), { x: -140, y: 0 })
  assert.deepEqual(dockOffset(home, [saved]), { x: 0, y: 0 })
})
test('a full-width dock avoids the last line and any buttons above it', () => {
  const dock = { left: 12, top: 503, width: 300, height: 47 }
  const obstacles = [
    { left: 35, right: 265, top: 500, bottom: 540 },
    { left: 60, right: 280, top: 451, bottom: 486 },
  ]
  const moved = dockOffset(dock, obstacles)
  assert.deepEqual(moved, { x: 0, y: -107 })
  const menu = { ...dock, left: 256, width: 44, height: 32 }
  assert.deepEqual(dockOffset(menu, [{ ...obstacles[0], left: 201 }]), { x: -107, y: 0 })
})
