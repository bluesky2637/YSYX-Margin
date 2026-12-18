import test from 'node:test'
import assert from 'node:assert/strict'
import { placement, newPlacement } from './layout/Placement.js'
import { pairLayout, pairSlots, pairBoxes, narrowStack } from './layout/PairLayout.js'
import { LayoutManager } from './layout/LayoutManager.js'
import { gap } from './layout/Geometry.js'

const prefs = { search: 'yes', scale: 'no', packing: 'off' }
const b = (id, x, y, width = 260, height = 100, more = {}) =>
  Object.freeze({ id, x, y, width, height, ...more })
const project = (y) => ({ y })
const add = (boxes, extra = {}, width = 260) => placement(boxes, 716, width, { ...prefs, ...extra })
const left = b('a', 0, 0, 370)
test('empty slot search and scale have independent effects', () => {
  assert.deepEqual(add([left]), { x: 388, y: 0, width: 260 })
  assert.deepEqual(add([left], { search: 'no' }), { x: 0, y: 146, width: 260 })
  assert.deepEqual(add([left], {}, 370), { x: 0, y: 146, width: 370 })
  assert.deepEqual(add([left], { scale: 'yes' }, 370), { x: 388, y: 0, width: 328 })
  assert.deepEqual(add([left], { scale: 'yes', search: 'no' }, 370), { x: 0, y: 146, width: 370 })
  assert.equal(add([b('a', 0, 0, 510)], { scale: 'yes' }).y, 146)
})
test('only fresh insertions use packing, left and right can have different heights', () => {
  const two = { packing: 'two' }
  const first = add([], two)
  assert.deepEqual(first, { side: 0, x: 0, y: 0, width: 349 })
  const l = { ...first, height: 400 }
  const r = add([l], two)
  assert.deepEqual(r, { side: 1, x: 367, y: 0, width: 349 })
  assert.deepEqual(add([l, { ...r, height: 30 }], two), { ...first, y: 446 })
  assert.equal(add([l], { packing: 'column' }).y, 446)
  assert.equal(placement([l], 420, 300, two).y, 446)
})
test('manual coordinates, ink and the original record remain intact', () => {
  const where = { layout: { manual: true, width: 370, layer: { x: 0.71, y: 250, span: 0 } } }
  assert.equal(newPlacement(where, prefs, [], 716, project), where)
  const ink = { layout: { ...where.layout, layer: { ...where.layout.layer, span: 716 } } }
  assert.equal(newPlacement(ink, { ...prefs, scale: 'yes', packing: 'two' }, [], 716, project), ink)
  const auto = { layout: { ...where.layout, manual: false } }
  const placed = newPlacement(auto, { ...prefs, packing: 'two' }, [], 716, project)
  assert.equal(placed.layout.layer.side, 0)
  assert.equal(auto.layout.layer.x, 0.71)
  assert.equal(auto.layout.layer.side, undefined)
})
test('two selected cards avoid a fixed third and detach independently by token', () => {
  const notes = ['a', 'b'].map((id) => ({ id, layout: { layer: { id: 'paper' } } }))
  const boxes = [left, b('b', 400, 0), b('c', 10, 72)]
  const layout = pairLayout({}, notes, boxes, project, 716)
  const slots = pairSlots(layout.pairs, new Map(notes.map((n) => [n.id, n])))
  const shown = pairBoxes(boxes, slots, 716)
  assert.deepEqual(
    shown.map(({ x, y }) => [x, y]),
    [
      [0, 218],
      [367, 218],
      [10, 72],
    ],
  )
  assert.equal(shown[2], boxes[2])
  assert.equal(left.y, 0)
  notes[0].layout.layer.token = 'moved'
  assert.deepEqual([...pairSlots(layout.pairs, new Map(notes.map((n) => [n.id, n]))).keys()], ['b'])
})
test('an expanded item can displace one neighbor without moving an entire column or cascading', () => {
  const items = [
    b('a', 0, 0, 240, 300, { rest: 60 }),
    b('b', 0, 120),
    b('c', 320, 120),
    b('d', 0, 350),
  ]
  const positions = (mode) => Object.fromEntries(LayoutManager(mode).arrange(items, 720).positions)
  const local = positions('local')
  assert.deepEqual([local.b.y, local.c.y, local.d.y], [450 + gap, 120, 350])
  assert.equal(positions('flow').c.y, 360)
  assert.equal(positions('free').b.y, 120)
  assert.equal(items[1].y, 120)
})
test('narrow pairs stack ahead of later automatic cards without saved coordinate changes', () => {
  const items = [
    b('a', 0, 0, 260, 240, { rest: 60, side: 0 }),
    b('b', 0, 0, 260, 90, { side: 1 }),
    b('c', 0, 160, 260, 80, { placed: true }),
  ]
  const manager = LayoutManager('flow')
  const plan = narrowStack(items, manager.arrange(items, 420), 420)
  assert.equal(plan.positions.get('b').y, 240 + gap)
  assert.equal(plan.positions.get('c').y, 240 + gap + 90 + gap)
  assert.equal(plan.bottom, 240 + gap + 90 + gap + 80)
  assert.equal(items[1].y, 0)
})

import { PaperLayout } from './layout/PaperLayout.js'
import { continuationStart } from './follow.js'

test('a continuation never searches the old rows above the reader', () => {
  const high = b('x', 0, 45, 250, 190, { side: 0 })
  const start = continuationStart({ top: -1500, bottom: 900 }, 60, 900)
  assert.ok(start > 1650 && start < 2050)
  for (const packing of ['off', 'column', 'two']) {
    const at = placement([high], 716, 260, { ...prefs, packing }, start)
    assert.equal(at.y, start)
    assert.equal(at.x, 0)
  }
  assert.deepEqual(placement([high], 716, 260, prefs), add([high]))
  assert.equal(continuationStart({ top: -1800, bottom: 260 }, 60, 900), 2060)
})
test('lower bound respects occupied lanes, side pairing and expanded rows', () => {
  const start = 920
  const x = b('block', 0, 630, 690, 500)
  assert.equal(placement([x], 716, 280, prefs, start).y, 1130 + gap)
  const side = b('half', 0, 960, 349, 340, { side: 0 })
  assert.equal(placement([side], 716, 280, { ...prefs, packing: 'two' }, start).side, 1)
  const surface = new PaperLayout()
  surface.arrange([b('old', 0, 20, 680, 650, { rest: 100 })], 716)
  const req = { layout: { width: 290, manual: false, layer: { x: 0, y: start } } }
  const saved = surface.prepare(req, prefs, 716).layout.layer
  assert.equal(saved.y, 370)
  assert.equal(req.layout.layer.y, start)
  assert.equal(
    surface
      .arrange([b('old', 0, 20, 680, 650, { rest: 100 }), b('new', 0, saved.y)], 716)
      .positions.get('new').y,
    start,
  )
})
test('sorted grid appends a continuation after the last saved row without moving manual targets', () => {
  const grid = new PaperLayout()
  grid.sync({ grid: 'grid' }, new Map(), 'flow')
  grid.arrange([b('end', 0, 1890), b('first', 0, 0)], 716)
  const req = { layout: { width: 270, manual: false, layer: { x: 0, y: 800 } } }
  assert.equal(grid.prepare(req, prefs, 716).layout.layer.y, 1891)
  req.layout.manual = true
  assert.equal(grid.prepare(req, prefs, 716), req)
})

import { defaultWidth, widthFields, withWidth } from './layout/CardWidth.js'
test('responsive presets are registered by card modules and resolved only on insertion', () => {
  const fields = widthFields([{ id: 'new', paperWidthLabel: '新卡' }, { id: 'other' }])
  assert.deepEqual(Object.keys(fields), ['width_new'])
  assert.equal(fields.width_new.initial, 'inherit')
  const paper = new PaperLayout()
  const request = { layout: { width: 260, layer: { x: 0, y: 0, span: 0 } } }
  const opts = { ...prefs, defaultWidth: defaultWidth.initial, width_new: 'wide' }
  const wide = paper.prepare(request, opts, 716, 'new')
  const full = paper.prepare(request, opts, 716, 'other')
  opts.defaultWidth = 'original'
  assert.equal(paper.width(716, 260, wide), 537)
  assert.equal(paper.width(420, 260, full), 420)
  assert.equal(paper.width(780, 260, full), 780)
  assert.equal(paper.width(716, 260, paper.prepare(request, opts, 716, 'text')), 260)
  assert.equal(paper.width(716, 260, { layout: withWidth(full.layout, 'original') }), 260)
  assert.equal(full.layout.width, 260)
  assert.equal(request.layout.layer.widthMode, undefined)
})
test('placement reserves the rendered width, even with preview scaling enabled', () => {
  const paper = new PaperLayout()
  paper.arrange([left], 716)
  const opts = { ...prefs, defaultWidth: 'full', scale: 'yes' }
  const req = { layout: { width: 260, layer: { x: 0, y: 0, span: 0 } } }
  const next = paper.prepare(req, opts, 716, 'text')
  assert.equal(next.layout.layer.y, 146)
  assert.equal(next.layout.layer.fit, true)
  const pair = paper.prepare(req, { ...opts, packing: 'two' }, 716, 'text')
  assert.equal(paper.width(716, 260, pair), 349)
  assert.equal(paper.width(440, 260, pair), 440)
  assert.equal(paper.width(716, 260, { layout: withWidth(req.layout, 'half') }), 349)
  assert.equal(paper.width(440, 260, { layout: withWidth(req.layout, 'half') }), 440)
})
test('manual targets keep their height coordinate and ink keeps its own geometry in a stack', () => {
  const paper = new PaperLayout()
  const opts = { ...prefs, defaultWidth: 'full' }
  const req = { layout: { manual: true, width: 280, layer: { x: 0.7, y: 230, span: 0 } } }
  const ink = { layout: { ...req.layout, layer: { ...req.layout.layer, span: 716 } } }
  const fresh = paper.prepare(req, opts, 716, 'image')
  assert.equal(fresh.layout.layer.y, 230)
  assert.equal(paper.width(716, 280, fresh), 716)
  assert.equal(paper.prepare(ink, opts, 716, 'ink'), ink)
  paper.sync({ grid: 'stack' }, new Map(), 'flow')
  assert.equal(paper.width(716, 280, req), 716)
  assert.equal(paper.width(716, 280, ink), 280)
  paper.sync({}, new Map(), 'flow')
  assert.equal(paper.width(716, 280, req), 280)
})
