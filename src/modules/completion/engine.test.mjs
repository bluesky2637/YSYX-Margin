import test from 'node:test'
import assert from 'node:assert/strict'
import { choices } from './engine.js'
test('templates preserve indentation and put caret inside body', () => {
  const s = '  always_f'
  const t = choices(s, s.length, 'sv').find((x) => x.label === 'always_ff …')
  assert.equal(t.insert, 'always_ff @(posedge clk) begin\n      \n  end')
  assert.equal(t.caret, s.slice(0, t.start).length + t.insert.indexOf('\n  end'))
  assert.equal(choices('pri', 3, 'c')[0].label, 'printf')
  assert.equal(choices('pri', 3, 'verilog').length, 0)
})
test('suppress inside quotes, comments, mid-word and oversized input', () => {
  for (const s of ['// pri', '"pri', 'x'.repeat(80001)])
    assert.deepEqual(choices(s, s.length, 'auto'), [])
  assert.deepEqual(choices('printf', 3, 'c'), [])
  assert.deepEqual(choices('pri', 3, 'plain', true), [])
  assert.equal(choices('pri', 3, 'auto').length <= 5, true)
  assert.equal(choices('a_long_name; a_l', 16, 'c')[0].label, 'a_long_name')
})
