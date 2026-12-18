import test from 'node:test'
import assert from 'node:assert/strict'
import { preferences } from '../src/data/display.js'
import { shortcuts, sections } from '../src/app/settings-sections.js'
function setup() {
  let event
  const db = {},
    updates = [],
    keys = []
  const storage = {
    local: {
      async get(list) {
        keys.push(...list)
        return { ...db }
      },
      async set(patch) {
        Object.assign(db, patch)
      },
    },
    onChanged: {
      addListener(f) {
        event = f
      },
      removeListener(f) {
        if (f === event) event = null
      },
    },
  }
  const mods = ['one', 'two'].map((id) => ({
    id,
    display: { fields: { size: { initial: '10', choices: { 10: 'small', 14: 'large' } } } },
  }))
  const pref = preferences(mods, storage, (owners) => updates.push([...owners]))
  return { db, storage, pref, updates, keys, dispatch: (...args) => event?.(...args) }
}
test('display choices are scoped to their owner and unexpected values use defaults', async () => {
  const { pref, db, updates, keys, dispatch } = setup()
  db['margin7:display:one:size'] = '14'
  await pref.start()
  assert.deepEqual(keys, ['margin7:display:one:size', 'margin7:display:two:size'])
  assert.deepEqual(pref.read('one'), { size: '14' })
  assert.deepEqual(pref.read('two'), { size: '10' })
  const delta = { [keys[0]]: { newValue: 'auto' }, [keys[1]]: { newValue: '14' } }
  dispatch(delta, 'sync')
  assert.equal(updates.length, 1)
  dispatch(delta, 'local')
  assert.deepEqual(updates, [['one'], ['one', 'two']])
  assert.equal(pref.read('one').size, '10')
  assert.equal(pref.read('two').size, '14')
  dispatch({ [keys[1]]: {} }, 'local')
  assert.equal(pref.read('two').size, '10')
  pref.stop()
  dispatch(delta, 'local')
  assert.equal(pref.read('two').size, '10')
})
test('invalid settings and failed writes leave saved state intact; subsequent writes continue', async () => {
  const { pref, storage, db, updates } = setup()
  await pref.start()
  assert.throws(() => pref.set('one', { size: 14 }))
  assert.throws(() => pref.set('unknown', { size: '14' }))
  assert.throws(() => pref.set('one', { size: 'toString' }))
  const save = storage.local.set
  storage.local.set = async () => {
    throw Error('full')
  }
  await assert.rejects(pref.set('one', { size: '14' }), /full/)
  assert.equal(pref.read('one').size, '10')
  assert.deepEqual(updates, [])
  storage.local.set = save
  await Promise.all([
    pref.set('one', { size: '14' }),
    pref.set('two', { size: '14' }),
    pref.set('one', { size: '10' }),
  ])
  assert.deepEqual(db, { 'margin7:display:one:size': '10', 'margin7:display:two:size': '14' })
})
import { rule, validMark } from '../src/data/mark-style.js'
test('marker values reject unsupported CSS and accept chosen pattern and color', () => {
  const base = { hue: '#FF3344', pattern: 'wavy', weight: '2', line: 'strong' }
  assert(validMark(base))
  assert.match(rule(base), /wavy #FF3344f4.*2px/)
  for (const patch of [
    { hue: '#ff0000;' },
    { pattern: 'wavy;display:none' },
    { weight: '0' },
    { line: '__proto__' },
  ]) {
    assert.equal(rule({ ...base, ...patch }), '')
  }
})

import { reading, marksOnly, temporaryCards } from '../src/surfaces/reading.js'
test('default hides standalone cards, with separate auto and manual choices', () => {
  const prefs = Object.fromEntries(
    Object.entries(reading.display.fields).map(([k, v]) => [k, v.initial]),
  )
  for (const k of ['text', 'vocabulary', 'image', 'ink', 'code']) {
    assert.equal(marksOnly(prefs, k, false), true)
    assert.equal(marksOnly({ ...prefs, mode: 'auto' }, k, false), false)
    assert.equal(marksOnly({ ...prefs, mode: 'auto' }, k, true), true)
    assert.equal(marksOnly({ ...prefs, [k]: 'show' }, k, true), false)
  }
})
test('closing a temporary card waits for a successful save and respects reentry', async () => {
  let changed = 0,
    ok = false
  const card = { marksOnly: true, box: { contains: (t) => t === 'inside' } }
  const service = temporaryCards(new Map([['a', card]]), async () => ok, {
    layout() {
      changed++
    },
  })
  service.show(card)
  await service.leave(null, () => true)
  assert.ok(service.active())
  ok = true
  await service.leave('inside', () => true)
  await service.leave(null, () => false)
  assert.ok(service.active())
  await service.leave(null, () => true)
  assert.equal(service.active(), false)
  assert.equal(changed, 2)
})

test('common settings link to the original fields of active modules only', () => {
  const space = {
    id: 'space',
    display: { fields: { afterExpand: {}, expandFocus: {}, collapseView: {}, follow: {} } },
  }
  const reading = { id: 'reading', display: { fields: { mode: {} } } }
  const items = shortcuts([space, reading])
  assert.deepEqual(
    items.map(([mod, key]) => [mod.id, key]),
    [
      ['reading', 'mode'],
      ['space', 'expandFocus'],
      ['space', 'afterExpand'],
      ['space', 'collapseView'],
    ],
  )
  assert.equal(items[1][0], space)
  assert.deepEqual(shortcuts([reading]), [[reading, 'mode']])
})
test('grouping preserves new optional fields, filters absent fields and prevents duplicates', () => {
  const display = {
    fields: { mode: {}, width_code: {}, weight: {}, pattern: {} },
    common: ['pattern', 'weight', 'mode', 'mode', 'missing'],
  }
  assert.deepEqual(sections({ display }), {
    primary: ['pattern', 'weight', 'mode'],
    advanced: ['width_code'],
  })
})
test('modules without a common list still show all original controls directly', () => {
  const display = { fields: { hue: {}, pattern: {}, weight: {}, line: {} } }
  assert.deepEqual(sections({ display }), {
    primary: ['hue', 'pattern', 'weight', 'line'],
    advanced: [],
  })
})
