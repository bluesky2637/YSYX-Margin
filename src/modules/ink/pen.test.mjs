import { test } from 'node:test'
import assert from 'node:assert/strict'
import { finishStroke } from './pen.js'
test('smooth only finished solid strokes and keep both end points', () => {
  const points = [
    [0, 0],
    [0.01, 0],
    [3, 4],
    [7, 4],
    [13, 8],
    [17, 15],
  ]
  const line = { width: 3, points }
  finishStroke(line)
  assert.deepEqual(line.points[0], points[0])
  assert.deepEqual(line.points.at(-1), points.at(-1))
  assert.notDeepEqual(line.points, points)
  const dotted = { width: 3, dash: 'dotted', points }
  finishStroke(dotted)
  assert.equal(dotted.points, points)
})
