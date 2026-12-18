import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { dictionary, shard } from './dictionary.js'
import { meanings, newLines, pronunciation } from './meanings.js'

const load = (name) => readFile(new URL('./dictionary/' + name, import.meta.url))
const lookup = dictionary(async (name) => new Response(await load(name)))

test('all packaged ECDICT shards have the declared hash, word count and routing', async () => {
  const meta = JSON.parse(await load('index.json'))
  assert.equal(meta.parts, 128)
  assert.equal(Object.keys(meta.files).length, meta.parts)
  let total = 0
  for (const [file, digest] of Object.entries(meta.files)) {
    const data = await load(file)
    assert.equal(createHash('sha256').update(data).digest('hex'), digest)
    const words = JSON.parse(gunzipSync(data))
    for (const key in words) {
      assert.equal(shard(key), file)
      total++
    }
  }
  assert.equal(total, meta.entries)
  assert(total > 390000)
})

test('lookup preserves available IPA, lemmas and irregular verb meanings', async () => {
  const ordinary = await lookup(' Significant. ')
  assert.match(ordinary.translation, /重要/)
  assert.match(pronunciation(ordinary), /sig/)
  assert.equal((await lookup('peripherals')).lemma, 'peripheral')
  assert.match((await lookup('went')).translation, /去, 走/)
  assert.deepEqual(await lookup('don’t'), await lookup("don't"))
  assert.equal(await lookup('zzqxzzqxyz'), null)
})

test('invalid selections do not read any resource, and failed reads can be retried', async () => {
  const requests = []
  const read = dictionary(async (file) => {
    requests.push(file)
    if (requests.length === 1) return new Response('', { status: 404 })
    return new Response(await load(file))
  })
  for (const v of [0, {}, null, 'a/b', 'word word', 'a'.repeat(49), '读写']) {
    assert.equal(await read(v), null)
  }
  assert.equal(requests.length, 0)
  await assert.rejects(() => read('register'))
  const pair = await Promise.all([read('Register'), read('REGISTER')])
  assert.match(pair[0].translation, /寄存器/)
  assert.deepEqual(pair[0], pair[1])
  assert.equal(requests.length, 2)
  assert.match(requests[1], /^[a-f0-9]{2}\.bin$/)
})

test('technical terms take priority and full dictionary definitions remain available', async () => {
  const written = await lookup('written')
  const primary = meanings('written', written, 'technical')
  assert.equal(primary.options[0].text, '写入')
  assert.match(pronunciation(primary), /原形 write/)
  assert.equal(meanings('written', written, 'general').options[0].source, 'ECDICT')
  assert.equal(meanings('MMIO', null).options[0].text, '内存映射输入输出')
  assert.equal(meanings('zzqxzzqxyz', null).options.length, 0)
  assert.equal(
    meanings('xxyz', { translation: 'n. 普通\n[计] 计算机义' }).options[0].text,
    '计算机义',
  )
})

test('repeating an import adds only previously missing lines', () => {
  assert.equal(newLines('手写笔记\n写入', '写入'), '')
  assert.equal(newLines('写入\n自己的理解', '写入\n新内容'), '新内容')
  assert.equal(newLines('我写入了一个字节', '写入'), '写入')
})
