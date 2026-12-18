import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initialPaper,
  titleOf,
  summaryOf,
  validPaper,
  renamed,
  resized,
  titleLimit,
} from './content.js'

test('a question can be renamed or cleared without changing other fields', () => {
  const p = Object.freeze({ ...initialPaper(false), extra: 42 })
  assert.equal(summaryOf(p), '段间留白 · 340 px')
  const q = renamed(p, '  为什么 logbuf\n能重复使用？  ')
  assert.equal(titleOf(q), '为什么 logbuf 能重复使用？')
  assert.equal(summaryOf(q), titleOf(q))
  assert.deepEqual(renamed(q, '  '), p)
  assert.equal(titleOf(p), '')
})
test('changing the minimum height preserves the question and respects overflowing content', () => {
  const q = Object.freeze({ height: 340, title: '哪一步写入了文件？' })
  assert.deepEqual(resized(q, 160, 720), { ...q, height: 880 })
  assert.deepEqual(resized(q, -160, 720), { ...q, height: 180 })
  assert.equal(resized(q, 160, 8100), q)
  assert.equal(resized({ height: 160 }, -160, 160).height, 150)
})
test('paper validation enforces title and height limits separately', () => {
  for (const title of [undefined, '', 'a'.repeat(titleLimit)])
    assert.ok(validPaper({ height: 150, title }))
  for (const title of [null, 42, {}, 'a'.repeat(titleLimit + 1), 'a\nb'])
    assert.ok(!validPaper({ height: 340, title }))
  for (const height of [149, 8001, 5.4]) assert.ok(!validPaper({ height, title: 'test' }))
})

test('new spaces open for writing, while old canvas records stay valid', () => {
  assert.deepEqual(initialPaper(), { writing: true, height: 150 })
  assert.ok(validPaper(initialPaper()))
  assert.ok(validPaper({ height: 340 }))
  assert.equal(summaryOf({ ...initialPaper(), text: '第一条指令' }), '第一条指令')
})
