import test from 'node:test'
import assert from 'node:assert/strict'
import { inRegion, regionGeometry, stackRegion } from './regions.js'
test('same position after scroll, scale to a narrower area', () => {
  const a = { top: 20, left: 100, width: 600 }
  const p = inRegion(null, a, 250, 65, 160, true, true)
  assert.deepEqual(regionGeometry(p.layer, { ...a, top: -280 }, 160), { width: 160, x: 250, y: -235 })
  assert.deepEqual(regionGeometry(p.layer, { ...a, width: 300 }, 160), { width: 80, x: 175, y: 42.5 })
})
test('automatic cards skip manually placed content', () => {
  const used = []
  assert.equal(stackRegion(used, 30, 100, false), 30)
  assert.equal(stackRegion(used, 0, 40, true), 164)
  assert.equal(stackRegion(used, 0, 20, true), 238)
})
