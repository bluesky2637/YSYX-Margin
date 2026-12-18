import test from 'node:test'
import assert from 'node:assert/strict'
import { ordered } from './timeline.js'
test('select recent entries before chronological display without mutating stored order', () => {
  const entries = [4, 3, 2, 1]
  assert.deepEqual(ordered(entries, { limit: 'three', order: 'old' }, false), [2, 3, 4])
  assert.deepEqual(ordered(entries, { limit: 'one', order: 'old' }, false), [4])
  assert.deepEqual(ordered(entries, { limit: 'one', order: 'old' }, true), [1, 2, 3, 4])
  assert.deepEqual(entries, [4, 3, 2, 1])
})
