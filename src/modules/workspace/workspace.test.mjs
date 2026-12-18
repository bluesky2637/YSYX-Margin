import test from 'node:test'
import assert from 'node:assert/strict'
import { viewport } from './ViewportAdapter.js'
import { collapseController } from './CollapseController.js'
import { regionBounds, sideAt, viewOffset } from './RegionManager.js'
import { marginLayout } from '../../surfaces/MarginLayout.js'
import { widthPreferences } from './widths.js'
const plan = (changes = {}) =>
  viewport({
    width: 1440,
    height: 900,
    preferred: 'right',
    mode: 'both',
    closed: {},
    widths: {},
    compact: 'auto',
    ...changes,
  })

test('original delegates to the site, two sides balance, each single side moves the reader', () => {
  assert.equal(plan({ mode: 'original' }), null)
  const p = plan()
  assert.equal(p.start + p.content / 2, 720)
  assert.ok(plan({ mode: 'left' }).start > p.start)
  assert.ok(plan({ mode: 'right' }).start < p.start)
  assert.deepEqual(plan({ mode: 'focus' }).opened, [])
})
test('no over-compression at any width, lanes do not overlap the article', () => {
  for (const width of [320, 390, 600, 768, 820, 1039, 1041, 1200, 1440, 1890, 2400])
    for (const mode of ['left', 'right', 'both', 'focus'])
      for (const compact of ['auto', 'pan'])
        for (const widths of [{}, { left: 975, right: 630 }]) {
          const p = plan({ width, mode, compact, widths })
          assert.ok(p.content >= Math.min(560, width - 40))
          assert.ok(p.start >= p.left && p.end + p.right <= p.total)
          assert.ok(viewOffset(p, width) <= p.total - width)
        }
})
test('rotate with either side selected, then leave focus without changing closed sides', () => {
  const model = collapseController()
  model.setMode('both')
  const narrow = () => plan({ ...model.state(), width: 820, height: 1140 }).opened
  assert.deepEqual(narrow(), ['right'])
  model.toggle('left', false)
  assert.deepEqual(narrow(), ['left'])
  assert.deepEqual(plan(model.state()).opened, ['left', 'right'])
  model.toggle('right', true)
  model.setMode('focus')
  model.setMode(model.previous)
  assert.deepEqual(plan(model.state()).opened, ['left'])
  model.reveal('right')
  assert.deepEqual(narrow(), ['right'])
})
test('horizontal scrolling always measures pointer, article and rails in the same coordinate space', () => {
  const p = plan({ width: 390, compact: 'pan' })
  for (const side of ['left', 'right']) {
    const offset = viewOffset(p, 390, side),
      bounds = regionBounds(p, offset)
    assert.equal(sideAt(bounds, side === 'left' ? 30 : 360), side)
    assert.equal(sideAt(bounds, bounds.l + 20), undefined)
    assert.equal(bounds.right + offset, p.end)
  }
})
test('the automatic layout stacks within a workspace lane and still honors manual positions', () => {
  const legacy = marginLayout({ leftSpace: 330, rightSpace: 330 })
  const lane = marginLayout(regionBounds(plan(), 0))
  for (const arrange of [legacy, lane]) arrange('right', 40, 245, 70, false)
  assert.deepEqual(legacy('right', 40, 245, 70, false), { side: 'left', y: 40 })
  assert.deepEqual(lane('right', 40, 245, 70, false), { side: 'right', y: 120 })
  assert.deepEqual(lane('left', 40, 245, 70, false), { side: 'left', y: 40 })
  assert.deepEqual(lane('right', 55, 245, 70, true), { side: 'right', y: 55 })
})
test('drag previews never write storage, persisted width can be restored independently', async () => {
  let saved = {},
    listeners = new Set()
  const api = {
    local: { get: async () => saved, set: async (edits) => Object.assign(saved, edits) },
    onChanged: { addListener: (f) => listeners.add(f), removeListener: (f) => listeners.delete(f) },
  }
  const first = widthPreferences(api, () => {})
  await Promise.resolve()
  first.preview('right', 520)
  assert.deepEqual(saved, {})
  first.preview('right', null)
  first.change('right', 520)
  first.change('left', 310)
  first.change('right', 720)
  first.dispose()
  assert.equal(listeners.size, 0)
  const second = widthPreferences(api, () => {})
  await Promise.resolve()
  assert.deepEqual(second.read(), { left: 310, right: 720 })
  second.restore('right')
  assert.deepEqual(second.read(), { left: 310, right: 520 })
  second.dispose()
})

test('independent notes can share a click position without obscuring one another', () => {
  const place = marginLayout({ leftSpace: 410, rightSpace: 410 })
  for (const y of [40, 120, 200])
    assert.deepEqual(place('right', 40, 245, 70, true, true), { side: 'right', y })
  assert.deepEqual(place('left', 40, 245, 70, true, true), { side: 'left', y: 40 })
})
