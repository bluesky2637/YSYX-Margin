import test from 'node:test'
import assert from 'node:assert/strict'
import { opening, canonical, fenced, closingLength, pairedLine, pasteFences } from './fences.js'
import { fromMarkdown, validateDoc } from './schema.js'
import { validWriting } from '../../data/writing.js'
import { writingSession } from '../../data/writing-session.js'
import { writingAssets } from '../../data/writing-assets.js'
import { nextSide } from './image-layout.js'
import { enabled, markdownPaste, markdownPreferences } from './markdown.js'

test('language aliases, Chinese input and prose at the start of the line', () => {
  for (const [input, lang] of [
    ['\x60\x60\x60', 'auto'],
    ['···sv', 'sv'],
    ['｀｀｀c++', 'cpp'],
    ['~~~asm', 'riscv'],
    ['···verilog', 'verilog'],
  ])
    assert.equal(opening(input).language, lang)
  for (const text of ['这里有 ···', '\x60\x60c', '···不是代码', 'ab\x60\x60\x60'])
    assert.equal(opening(text), null)
  assert.equal(canonical('constructor'), 'auto')
  assert.equal(canonical('SystemVerilog'), 'sv')
})
test('Tiptap Markdown preserves literal C, nested delimiters and surrounding prose', () => {
  const code = 'if (a < b && b > 0) {\n  puts("\x60\x60\x60");\n}'
  const content = fromMarkdown('上面\n\n' + fenced(code, 'cpp') + '\n\n下面')
  assert.deepEqual(
    content.map((n) => n.type),
    ['paragraph', 'codeBlock', 'paragraph'],
  )
  assert.equal(content[1].content[0].text, code)
  validateDoc({ type: 'doc', content })
})
test('only local, ordered image references are accepted', async () => {
  const assets = writingAssets({ payload: {}, assetIds: [] }, () => {
    throw Error('unexpected read')
  })
  const src = assets.register('data:image/png;base64,YQ==')
  const p = {
    writing: true,
    text: '',
    doc: { type: 'doc', content: [{ type: 'image', attrs: { src, alt: '图.png' } }] },
  }
  assert.ok(validWriting(p, 1))
  assert.ok(!validWriting(p, 0))
  const b = await assets.batch(p.doc, { assetIds: [] })
  b.committed(['a1'])
  assert.equal(await assets.batch(p.doc, { assetIds: ['a1'] }), undefined)
  const recovered = await assets.batch(p.doc, { assetIds: [] })
  assert.equal(recovered.asset.items[0].data, 'data:image/png;base64,YQ==')
  p.doc.content[0].attrs.src = 'https://example.invalid/x'
  assert.ok(!validWriting(p, 1))
})
test('image width is optional and independent of the local attachment', () => {
  const attrs = { src: 'local:' + crypto.randomUUID(), alt: 'image' }
  const doc = { type: 'doc', content: [{ type: 'image', attrs }] }
  const valid = () => validWriting({ writing: true, doc, text: '' }, 1)
  assert.ok(valid())
  for (const width of [null, 1, 324, 1920]) {
    attrs.width = width
    assert.ok(valid())
    validateDoc(doc)
  }
  for (const width of [-1, 0, 0.25, '200px', 100001]) {
    attrs.width = width
    assert.ok(!valid())
  }
})
test('file read, concurrent keystrokes and delayed storage drain before fold', async () => {
  let release,
    resolveFirst,
    word = 'first',
    wait = new Promise((r) => (release = r))
  const writes = []
  const e = writingSession({
    write: async (n, patch) => {
      writes.push(patch.payload.text)
      if (writes.length === 1) await new Promise((r) => (resolveFirst = r))
      return { ...n, ...patch }
    },
    report() {},
    notify() {},
    readDraft: () => ({ text: word }),
    waitForFiles: () => wait,
    batch: async () => undefined,
  })
  e.reset({ id: 'a', payload: {} })
  e.change(false)
  const saving = e.flush()
  assert.equal(e.flush(), saving)
  assert.deepEqual(writes, [])
  wait = null
  release()
  await new Promise((r) => setTimeout(r, 0))
  word = 'last'
  e.change(false)
  resolveFirst()
  assert.ok(await saving)
  assert.deepEqual(writes, ['first', 'last'])
  assert.equal(e.dirty(), false)
})
test('failed saves block folding and preserve the draft for retry', async () => {
  let fail = true
  const e = writingSession({
    write: async (n) => {
      if (fail) throw Error('full')
      return n
    },
    report() {},
    notify() {},
    readDraft: () => ({ text: 'unsaved' }),
    waitForFiles: () => null,
    batch: async () => undefined,
  })
  e.reset({ id: 'a', payload: {} })
  e.change(true)
  assert.equal(await e.flush(), false)
  assert.equal(e.dirty(), true)
  fail = false
  assert.equal(await e.flush(), true)
  assert.equal(e.dirty(), false)
})

test('standalone three/four-dot terminators consume only their own line', () => {
  for (const marker of ['···', '····', '｀｀｀｀', '\x60'.repeat(4), '~~~~']) {
    assert.equal(opening(marker + 'c++').language, 'cpp')
    const code = '  int data = 0;\n'
    const text = code + '\n\t' + marker + '　'
    assert.equal(text.slice(0, -closingLength(text)), code)
    assert.equal(closingLength(marker), marker.length)
  }
  for (const line of [
    'puts("···");',
    '// ···',
    '...',
    '··',
    'x····',
    '···cpp',
    '···\nint pc;',
    '··· ···',
  ]) {
    assert.equal(closingLength(line), 0)
  }
  assert.equal(closingLength('x ····', true), 5)
  assert.equal(closingLength('x\ny ····', true), 0)
})

test('paired middle dots accept whole-line commits without swallowing the first word', () => {
  assert.deepEqual(pairedLine('··· int n; ····'), { text: 'int n;', language: 'auto' })
  assert.deepEqual(pairedLine('····c++ int n; ···'), { text: 'int n;', language: 'cpp' })
  assert.deepEqual(pairedLine('··· ····'), { text: '', language: 'auto' })
  assert.equal(pairedLine('正文 ··· x ···'), null)
  assert.equal(pairedLine('···注释'), null)
})

test('paste converts complete local pairs and respects literal examples in Markdown', () => {
  const ascii = '\x60'.repeat(3)
  const first = 'puts("' + ascii + '");'
  const second = '···c\nx\n····'
  const source = [
    '前文',
    '···c',
    first,
    '····',
    '中间',
    ascii + 'text',
    second,
    ascii,
    '····sv',
    'wire y;',
    '···',
    '后文',
  ].join('\r\n')
  const content = fromMarkdown(pasteFences(source))
  const blocks = content.filter((n) => n.type === 'codeBlock')
  assert.deepEqual(
    blocks.map((n) => n.attrs.language),
    ['c', 'plain', 'sv'],
  )
  assert.deepEqual(
    blocks.map((n) => n.content[0].text),
    [first, second, 'wire y;'],
  )
  assert.equal(pasteFences('随手记 ···\n正文'), null)
  assert.equal(pasteFences('···c\n没有结束'), null)
})

test('images auto-wrap at small widths and respect explicit alignment', () => {
  assert.equal(nextSide(null, 200, 800), 'left')
  assert.equal(nextSide('right', 480, 800), 'right')
  assert.equal(nextSide('block', 150, 800), 'block')
  assert.equal(nextSide('left', 481, 800), null)
  assert.equal(nextSide('right', null, 800), null)
})

test('portable document validates layout, heading and checkbox values', () => {
  const img = {
    type: 'image',
    attrs: { src: 'local:' + crypto.randomUUID(), alt: 'LW', width: 210, side: 'right' },
  }
  const heading = { type: 'heading', attrs: { level: 4, belowPicture: true } }
  const task = { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph' }] }
  const doc = { type: 'doc', content: [img, heading, { type: 'taskList', content: [task] }] }
  const valid = () => validWriting({ writing: true, doc, text: '' }, 1)
  assert.ok(valid())
  validateDoc(doc)
  for (const [node, name, bad] of [
    [img, 'side', 'auto'],
    [heading, 'level', 9],
    [heading, 'belowPicture', 'true'],
    [task, 'checked', 1],
  ]) {
    const before = node.attrs[name]
    node.attrs[name] = bad
    assert.ok(!valid())
    node.attrs[name] = before
  }
})

test('Markdown master suspends conversions without replacing user choices', () => {
  const prefs = {
    master: 'off',
    headings: 'alt',
    automatic: 'on',
    inline: 'off',
    blocks: 'on',
    paste: 'smart',
  }
  const paused = markdownPreferences(prefs)
  assert.equal(enabled(paused, 'blocks'), false)
  assert.equal(paused.paste, 'off')
  assert.equal(paused.headings, 'off')
  const resumed = markdownPreferences({ ...prefs, master: 'on' })
  assert.equal(enabled(resumed, 'blocks'), true)
  assert.equal(enabled(resumed, 'inline'), false)
  assert.equal(resumed.headings, 'alt')
  assert.equal(resumed.paste, 'smart')
})

test('Markdown paste modes preserve ordinary text, incomplete syntax and code', () => {
  const text = '### LW\n\n- [x] read\n- [ ] write'
  assert.deepEqual(
    markdownPaste(text).map((n) => n.type),
    ['heading', 'taskList'],
  )
  for (const example of [
    '#include <stdio.h>',
    'read_line(buf, len)',
    '### LW\n\n···c\nhello',
    '## title\n[text](url)',
    '## title\n[text](url)\n\n···c\nint x;\n···',

    '/*\n * Read a word\n */\nint val;',
    '## code\n<img src=x>',
    '## test\n[ref]: https://example.invalid',
  ]) {
    assert.equal(markdownPaste(example), null, example)
  }
  const block = '···c\n#include <stdio.h>\n···'
  assert.equal(markdownPaste(block, 'fences')[0].content[0].text, '#include <stdio.h>')
  assert.equal(markdownPaste(text, 'fences'), null)
  assert.equal(markdownPaste(block, 'off'), null)
})

test('conflicting writes follow the copy until the entire typing burst is durable', async () => {
  let release,
    firstDone,
    text = 'one'
  const signal = new Promise((resolve) => (firstDone = resolve))
  const wait = new Promise((resolve) => (release = resolve))
  const events = []
  const writer = writingSession({
    write: async (n, patch) => {
      events.push([n.id, patch.payload.text])
      if (n.id === 'original') {
        firstDone()
        await wait
      }
      return { ...n, ...patch, id: 'copy' }
    },
    report() {},
    notify() {},
    readDraft: () => ({ text }),
    waitForFiles: () => null,
    batch: async () => undefined,
    onFork: (owner, copy) => {
      assert.equal(writer.dirty(), false)
      events.push(['ready', owner, copy.id, copy.payload.text])
    },
  })
  writer.reset({ id: 'original', payload: {} })
  writer.change(true)
  const saving = writer.flush()
  await signal
  text = 'two'
  writer.change(true)
  release()
  assert.ok(await saving)
  assert.deepEqual(events, [
    ['original', 'one'],
    ['copy', 'two'],
    ['ready', 'original', 'copy', 'two'],
  ])
})

test('a slow previous save does not persist the next unconfirmed IME candidate', async () => {
  let release,
    text = '先写'
  const writes = []
  const writer = writingSession({
    write: async (n, patch) => {
      writes.push(patch.payload.text)
      if (writes.length === 1) await new Promise((ok) => (release = ok))
      return { ...n, ...patch, revision: n.revision + 1 }
    },
    report() {},
    notify() {},
    readDraft: () => ({ text }),
    waitForFiles: () => null,
    batch: () => undefined,
  })
  writer.reset({ id: 'one', revision: 1, payload: {} })
  writer.change(false)
  const job = writer.flush()
  await Promise.resolve()
  writer.pause()
  text = '先写zhong'
  writer.change(true)
  release()
  await job
  assert.deepEqual(writes, ['先写'])
  assert.ok(writer.dirty())
  text = '先写中'
  writer.schedule()
  await writer.flush()
  assert.deepEqual(writes, ['先写', '先写中'])
  assert.equal(writer.dirty(), false)
})
