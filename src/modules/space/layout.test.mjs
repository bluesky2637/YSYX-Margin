import test from 'node:test'
import assert from 'node:assert/strict'
import { LayoutManager, chooseLayout, layoutMode } from './layout/LayoutManager.js'
import { toLocalY, toDisplayY } from './layout/Geometry.js'

const box = (id, y, height, extra = {}) =>
  Object.freeze({ id, x: 0, y, width: 210, height, auto: false, collapsed: false, ...extra })
const source = box('src', 50, 800, { rest: 200 })
const note = box('label', 400, 52, { x: 300 })
const img = box('img', 470, 205, { x: 550 })
const code = box('code', 644, 540)
const mix = Object.freeze([img, source, note, code])
const pos = (items, mode = 'flow', span = 750) =>
  Object.fromEntries(LayoutManager(mode).arrange(items, span).positions)

test('growth from 200 to 800 translates the complete lower group exactly 600 px', () => {
  const result = pos([box('up', 0, 33), ...mix, box('side', 61, 300, { x: 302 })])
  assert.deepEqual(result, {
    src: { x: 0, y: 50 },
    side: { x: 302, y: 61 },
    up: { x: 0, y: 0 },
    label: { x: 300, y: 1000 },
    img: { x: 550, y: 1070 },
    code: { x: 0, y: 1244 },
  })
  assert.deepEqual(pos(mix), pos(mix))
})
test('free mode ignores growth, manual overlaps do not start chain reactions', () => {
  assert.equal(pos(mix, 'free').img.y, 470)
  assert.equal(pos([note, img, code]).code.y, 644)
  assert.equal(pos([{ ...source, collapsed: true }, img]).img.y, 470)
})
test('one maximum per row, independent rows add their growth', () => {
  const items = [
    ...mix,
    box('side', 60, 330, { rest: 60, x: 350 }),
    box('second', 290, 190, { rest: 30 }),
  ]
  assert.equal(pos(items).second.y, 890)
  assert.equal(pos(items).label.y, 400 + 600 + 160)
})
test('round trip coordinates across several expanded rows including inside the space', () => {
  const cuts = [
    { at: 40, by: 207 },
    { at: 318, by: 360 },
  ]
  for (let px = 0; px < 1500; px += 0.5) {
    const { y, inset } = toLocalY(cuts, px)
    assert.equal(toDisplayY(cuts, y, inset), px)
  }
})
test('automatic items move just once, with stable starting slots', () => {
  const rows = [box('a', 0, 400, { rest: 50, auto: true }), box('b', 0, 80, { auto: true })]
  assert.equal(pos(rows).b.y, 434)
})
test('managers are isolated and never accumulate offsets across layout passes', () => {
  const a = LayoutManager('flow'),
    b = LayoutManager('flow')
  for (let i = 0; i < 100; i++) a.arrange(mix, 760)
  assert.deepEqual(a.project(1100), { y: 500 })
  assert.deepEqual(b.project(1100), { y: 1100 })
  assert.equal(a.reference({ id: 'a', rest: 10 }, 350).rest, 10)
  a.arrange([], 760)
  assert.deepEqual(a.project(1100), { y: 1100 })
})
test('grid orders by original position and uses the tallest entry in each row', () => {
  const grid = LayoutManager('grid')
  assert.equal(grid.width(750, 700), 366)
  assert.equal(grid.width(480, 700), 480)
  const { positions, bottom } = grid.arrange(mix, 750)
  assert.deepEqual(positions.get('label'), { x: 384, y: 0 })
  assert.deepEqual(positions.get('img'), { x: 0, y: 846 })
  assert.equal(bottom, 1386)
  assert.deepEqual(pos(mix, 'grid', 480), pos(mix, 'column', 480))
})
test('restore a grid to the earlier mode, clear override or follow default', () => {
  const base = Object.freeze({ arrangement: 'free', collapsed: false })
  const grid = chooseLayout(base, 'grid')
  assert.equal(layoutMode(grid, 'flow'), 'grid')
  assert.equal(layoutMode(chooseLayout(grid, 'restore'), 'flow'), 'free')
  assert.equal(layoutMode(chooseLayout(grid, 'default'), 'flow'), 'flow')
  assert.equal(layoutMode({}, 'free'), 'free')
  assert.equal(layoutMode({ grid: 'constructor' }, undefined), 'flow')
})

import { PaperLayout } from './layout/PaperLayout.js'
test('two papers have independent layout policies, projection and card measurements', () => {
  const first = new PaperLayout(),
    second = new PaperLayout()
  const kids = new Map(mix.map((b) => [b.id, b]))
  first.sync({}, kids, 'flow')
  second.sync({ arrangement: 'free' }, kids, 'flow')
  first.arrange(mix, 750)
  second.arrange(mix, 750)
  assert.equal(first.manager.project(1000).y, 400)
  assert.equal(second.manager.project(1000).y, 1000)
  first.sync({}, new Map(), 'flow')
  assert.equal(first.boxes.length, 0)
  assert.equal(second.boxes.length, 4)
})
test('changing to grid bypasses insertion without mutating the chosen location', () => {
  const paper = new PaperLayout()
  paper.sync({ grid: 'grid' }, new Map(), 'free')
  const where = Object.freeze({ layout: Object.freeze({ width: 200, layer: { id: 'p' } }) })
  assert.equal(paper.prepare(where, { packing: 'two' }, 740), where)
  paper.sync({}, new Map(), 'free')
  assert.equal(paper.prepare(where, { packing: 'two' }, 740).layout.layer.side, 0)
  assert.deepEqual(where.layout.layer, { id: 'p' })
})
