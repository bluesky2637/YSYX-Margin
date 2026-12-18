import test from 'node:test'
import assert from 'node:assert/strict'
import { pasteBody, tabularText } from './clipboard.js'
import { sections } from './guide.js'
import { validateDoc, writingSchema } from './schema.js'
import { validWriting } from '../../data/writing.js'

function check(body) {
  const doc = { type: 'doc', content: body }
  validateDoc(doc)
  assert.ok(validWriting({ writing: true, doc, text: '' }, 0))
  return writingSchema().nodeFromJSON(doc)
}
test('every paste example in the handbook is a valid, storable Tiptap document', () => {
  const examples = sections.flatMap((s) => s[1]).filter((e) => e[1] === '粘贴')
  assert.ok(examples.length >= 9)
  for (const [name, , , value] of examples) {
    const body = pasteBody(value, 'smart')
    assert.ok(body, name)
    const doc = check(body)
    assert.ok(doc.textContent.trim(), name)
    assert.equal(pasteBody(value, 'off'), null)
  }
})
test('table header, alignment, links and inline marks survive parsing and JSON', () => {
  const [table] = pasteBody(
    '| a | b | c |\n|:--|:-:|--:|\n| **bold** | [原文](https://ysyx.oscc.cc/) | `addr` |',
    'smart',
  )
  const doc = check([table])
  assert.deepEqual(
    table.content[0].content.map((c) => [c.type, c.attrs.align]),
    [
      ['tableHeader', 'left'],
      ['tableHeader', 'center'],
      ['tableHeader', 'right'],
    ],
  )
  assert.deepEqual(
    table.content[1].content.map((c) => c.content[0].content[0].marks[0].type),
    ['bold', 'link', 'code'],
  )
  check(doc.toJSON().content)
})
test('plain text needs an explicit separator and enough rows', () => {
  for (const s of ['A B C\n1 2 3', 'X\tY', '\tif (cond)\n\t  return;', 'A\tB\nx\ty\tz'])
    assert.equal(tabularText(s), null)
  const rows = check(tabularText('a\tb\tc\r\n1\t\t3\r\n')).firstChild
  assert.equal(rows.childCount, 2)
  assert.equal(rows.lastChild.child(1).textContent, '')
})
test('table shape and spans are validated independently of the editor', () => {
  const doc = { type: 'doc', content: tabularText('a\tb\n1\t2') }
  const row = doc.content[0].content[0]
  const valid = () => validWriting({ writing: true, doc, text: '' }, 0)
  assert.ok(valid())
  row.content[0].attrs = { colspan: 0 }
  assert.ok(!valid())
  row.content[0].attrs = { rowspan: -2 }
  assert.ok(!valid())
  row.content[0].attrs = { align: 'top' }
  assert.ok(!valid())
  row.content[0].attrs = { align: 'center' }
  assert.ok(valid())
  row.content[1].type = 'heading'
  assert.ok(!valid())
})
