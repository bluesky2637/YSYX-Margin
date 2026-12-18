import test from 'node:test'
import assert from 'node:assert/strict'
import { searchIndex } from './search.js'
import { REC } from '../../data/model.js'
const note = (id, text, revision = 1) => ({
  id,
  revision,
  updatedAt: revision,
  summary: '标题',
  payload: { text },
  anchor: { q: '访存' },
  page: '/docs/d/5.html',
})
test('cross-page search updates only changed ids and accepts partial Chinese and code', async () => {
  let reads = 0
  const index = searchIndex({
    getKeys: async () => [REC + 'a', 'margin7:a:photo'],
    get: async (keys) => {
      reads++
      assert.deepEqual(keys, [REC + 'a'])
      return { [REC + 'a']: note('a', 'lw paddr_READ 原始笔记') }
    },
  })
  assert.deepEqual(await index.search('ddr_re'), ['a'])
  assert.deepEqual(await index.search('始笔'), ['a'])
  index.update('b', note('b', '新的笔记', 2))
  assert.deepEqual(await index.search('标题'), ['b', 'a'])
  index.update('a', note('a', '修改后', 3))
  assert.deepEqual(await index.search('笔记'), ['b'])
  assert.deepEqual(await index.search('访存'), ['a', 'b'])
  index.update('a', null)
  assert.deepEqual(await index.search('修改'), [])
  assert.equal(reads, 1)
})
test('a newer notification during cold start wins over the stale read', async () => {
  const index = searchIndex({
    getKeys: async () => [REC + 'a'],
    get: async () => {
      index.update('a', note('a', '新内容', 3))
      return { [REC + 'a']: note('a', '旧内容') }
    },
  })
  assert.deepEqual(await index.search('新内容'), ['a'])
  assert.deepEqual(await index.search('旧内容'), [])
})
