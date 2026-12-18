import { collect, matcher, term } from './terms.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
test('case, identifiers, punctuation and longest terms', () => {
  const find = matcher(
    new Map(['总线', '总线协议', 'memory mapped', 'mmio', 'c++', 'bus'].map((t) => [t, []])),
  )
  const text = '总线协议与总线 MMIO，xmmio busy bus mmio_1 C++ Memory  mapped'
  assert.deepEqual(
    find(text).map((h) => text.slice(h.start, h.end)),
    ['总线协议', '总线', 'MMIO', 'bus', 'C++', 'Memory  mapped'],
  )
  assert(!term('x'.repeat(65)))
  assert(!term('这是。下一句'))
  assert(term(' 寄存器堆 ') === '寄存器堆')
})
test('explicit terms travel, private notes stay in the lecture', () => {
  const make = (kind, id, payload, extra = {}) => ({
    kind,
    id,
    schemaVersion: 1,
    payload,
    page: '/docs/a',
    anchor: { title: 'D5', exact: 'MMIO' },
    extensions: {},
    ...extra,
  })
  const list = [
    make('recall', 'a', { word: 'MMIO', text: 'my interpretation' }, { updatedAt: 1 }),
    make('vocabulary', 'b', { word: 'mmio', text: 'word' }, { updatedAt: 5, page: '/docs/b' }),
    make('recall', 'd', { word: 'mmio', text: 'removed' }, { deletedAt: 1 }),
    make('highlight', 'e', { color: 0 }),
    make('text', 'f', { text: 'comment' }, { extensions: { relatedIds: ['e'] }, updatedAt: 3 }),
    make(
      'text',
      'g',
      { text: 'wrong page' },
      { page: '/docs/b', extensions: { relatedIds: ['e'] } },
    ),
  ]
  assert.deepEqual(
    collect(list)
      .get('mmio')
      .map((n) => n.id),
    ['b', 'a'],
  )
  assert.deepEqual(
    collect(list, { includeText: true })
      .get('mmio')
      .map((n) => n.id),
    ['b', 'f', 'a'],
  )
  assert.deepEqual(
    collect(list, { vocabulary: false })
      .get('mmio')
      .map((n) => n.id),
    ['a'],
  )
})

test('each interpretation keeps its creation order and only its own snippet', () => {
  const make = (id, kind, page = '/docs/a') => ({
    id,
    kind,
    schemaVersion: 1,
    page,
    anchor: { type: 'range', exact: 'MMIO', title: 'D5' },
    payload: { word: 'MMIO', text: id },
    extensions: {},
  })
  const old = { ...make('old', 'recall'), createdAt: 1, updatedAt: 999 }
  const next = { ...make('new', 'recall'), createdAt: 2, updatedAt: 2 }
  const snippet = { ...make('snippet', 'code'), extensions: { relatedIds: ['old'] } }
  const other = { ...make('private', 'code', '/docs/b'), extensions: { relatedIds: ['old'] } }
  const all = [old, next, snippet, other]
  const entries = collect(all, { includeCode: true }).get('mmio')
  assert.deepEqual(
    entries.map((n) => n.id),
    ['new', 'old'],
  )
  assert.deepEqual(
    entries[1].codes.map((n) => n.id),
    ['snippet'],
  )
  assert(!entries[0].codes)
  assert(!JSON.stringify(collect(all).get('mmio')).includes('snippet'))
  snippet.deletedAt = 1
  assert(!collect(all, { includeCode: true }).get('mmio')[1].codes)
})

test('title keys work independently, prefer custom names, and never index body text', () => {
  const make = (id, kind, payload, relatedIds = []) => ({
    id,
    kind,
    payload,
    schemaVersion: 1,
    anchor: { exact: '原文片段', q: '出处' },
    extensions: { relatedIds },
    page: '/docs/original',
  })
  const mark = make('h', 'highlight', {}, ['note'])
  const named = make('note', 'text', { title: 'Memory   Trace', text: '逐条记录访存' })
  const single = make('side', 'text', { title: '访问内存', text: '' })
  const anonymous = make('u', 'text', { text: '不参与匹配' })
  const records = [mark, named, single, anonymous]
  const find = (textMatch) => collect(records, { includeText: true, textMatch })
  assert.equal(collect(records).size, 0)
  assert.deepEqual([...find('prefer').keys()], ['memory trace', '访问内存'])
  assert.equal(find('prefer').get('memory trace')[0].context, '出处')
  assert.deepEqual([...find('selection').keys()], ['原文片段'])
  assert.equal(find('both').size, 3)
  assert.equal(collect(records, { includeText: true, linkedText: false }).size, 2)
  named.payload.title = ''
  assert.deepEqual([...find('title').keys()], ['访问内存'])
  assert.deepEqual([...find('prefer').keys()], ['原文片段', '访问内存'])
  single.deletedAt = 1
  assert.equal(find('title').size, 0)
})

test('matching original and title aliases deduplicates each note, honors boundaries and rename', () => {
  const note = {
    id: 'n',
    kind: 'text',
    payload: { text: 'mtrace', title: 'MMIO' },
    anchor: {},
    page: '/docs/a',
    schemaVersion: 1,
    extensions: { relatedIds: ['m'] },
  }
  const mark = { ...note, id: 'm', kind: 'highlight', anchor: { exact: 'mmio' }, extensions: {} }
  const entries = () => collect([mark, note], { includeText: true, textMatch: 'both' })
  assert.equal(entries().get('mmio').length, 1)
  assert.equal(matcher(entries())('xMMIO MMIO mmio_2 mtrace').length, 1)
  note.payload.title = '寄存器堆'
  assert.equal(matcher(entries())('寄存器堆 mmio').length, 2)
  assert.equal(collect([mark, note]).size, 0)
})

test('page notes match only explicit titles even alongside a manually linked highlight', () => {
  const note = {
    id: 'a',
    kind: 'text',
    schemaVersion: 1,
    page: '/docs/5',
    payload: { text: '格式化字符串' },
    anchor: { type: 'page', q: '', head: '', title: '' },
  }
  const source = {
    ...note,
    id: 'b',
    kind: 'highlight',
    anchor: { type: 'range', q: '原文摘录', exact: '打印' },
    extensions: { relatedIds: ['a'] },
  }
  const find = (textMatch = 'prefer') => collect([note, source], { includeText: true, textMatch })
  assert.equal(find().size, 0)
  note.payload.title = 'FMT_WORD'
  for (const mode of ['prefer', 'title', 'both']) {
    const terms = find(mode)
    assert.deepEqual([...terms.keys()], ['fmt_word'])
    assert.equal(terms.get('fmt_word')[0].context, '')
    assert.equal(matcher(terms)('FMT_WORD 格式化字符串 打印 FMT_WORD_2').length, 1)
  }
  assert.equal(find('selection').size, 0)
  note.payload.title = ''
  assert.equal(find('both').size, 0)
})
