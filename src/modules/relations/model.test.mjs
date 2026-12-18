import test from 'node:test'
import assert from 'node:assert/strict'
import { neighbours } from '../../data/links.js'
test('relations are reciprocal, page-scoped, and survive deletion and recovery', () => {
  const row = (id, ...relatedIds) => ({ id, page: 'd5', extensions: { relatedIds } })
  const h = row('h'),
    code = row('code', 'h'),
    image = row('image', 'h', 'code')
  const rows = [h, code, image, { ...row('other', 'h'), page: 'd4' }]
  assert.deepEqual(neighbours(rows, h), [code, image])
  assert.deepEqual(neighbours(rows, code), [h, image])
  h.deletedAt = 1
  assert.deepEqual(neighbours(rows, code), [image])
  h.deletedAt = 0
  assert.deepEqual(neighbours(rows, image), [code, h])
})
