import test from 'node:test'
import assert from 'node:assert/strict'
import { gloss, term } from './lexicon.js'
test('selection accepts only individual terms and abbreviations', () => {
  for (const w of ['MMIO', 'register', 'RISC-V', 'memory-mapped', "don't"])
    assert.equal(term(' ' + w + ' '), w)
  for (const w of ['多个', 'device interface', 'printf()', 'n[0]', 'a+b', 'foo_bar', '11', ''])
    assert.equal(term(w), '')
})
test('glosses stay local, cover inflections and keep spaces', () => {
  assert.equal(gloss('instructions'), '指令')
  assert.equal(gloss('MMIO'), '内存映射输入输出')
  assert.equal(gloss('volatile'), '易变的，C 中的类型限定符')
  assert.equal(gloss('unknownword'), '')
})
