import test from 'node:test'
import assert from 'node:assert/strict'
import { commandsFor, definitionActions } from './actions.js'
import { collect } from './terms.js'
test('definitions and text notes can be removed from both views, attached highlights cannot', () => {
  for (const manager of [true, false]) {
    for (const kind of ['vocabulary', 'text', 'highlight', 'recall']) {
      const ids = commandsFor(
        { kind },
        { manager, prefs: { edit: 'no' }, local: false, relations: true },
      )
      assert.equal(ids.includes('trash'), kind === 'recall' || kind === 'text')
      assert.equal(ids.includes('edit'), kind === 'recall' && manager)
      assert.equal(ids.includes('link'), false)
    }
  }
})
test('removing a duplicate preserves the linked code and undo reattaches to its exact source', () => {
  const first = {
    page: '/docs/a',
    schemaVersion: 1,
    id: 'one',
    kind: 'recall',
    payload: { word: 'ace', text: 'the same' },
    anchor: {},
  }
  const second = { ...first, id: 'two' }
  const code = {
    ...first,
    id: 'code',
    kind: 'code',
    payload: { text: 'int a;' },
    extensions: { relatedIds: ['one'] },
  }
  const group = () => collect([first, second, code], { includeCode: true }).get('ace')
  first.deletedAt = 1
  assert.deepEqual(
    group().map((x) => [x.id, x.codes?.length ?? 0]),
    [['two', 0]],
  )
  assert.equal(code.payload.text, 'int a;')
  first.deletedAt = 0
  assert.deepEqual(
    group().map((x) => [x.id, x.codes?.length ?? 0]),
    [
      ['one', 1],
      ['two', 0],
    ],
  )
})

test('preview deletion refuses unsaved edits, stale versions and different records', async () => {
  const note = { id: 'note', kind: 'text', revision: 3, local: true }
  let ready = false
  const removed = []
  const { remove } = definitionActions(
    {
      get: () => note,
      say() {},
      finishEdit: async () => ready,
      trash: async (snapshot) => {
        removed.push(snapshot.id)
        return snapshot
      },
    },
    { reopen: assert.fail },
  )
  assert.equal(await remove(note), false)
  ready = true
  assert.equal(await remove({ ...note, revision: 2 }), false)
  assert.equal(await remove({ ...note, kind: 'recall' }), false)
  assert.equal(await remove(note), true)
  assert.deepEqual(removed, ['note'])
})

test('a paragraph preview can remove standalone cards without exposing deletion on attachments', () => {
  for (const kind of ['image', 'ink', 'code']) {
    assert.ok(commandsFor({ kind, local: true }, {}).includes('trash'))
    assert.ok(!commandsFor({ kind }, {}).includes('trash'))
  }
})
