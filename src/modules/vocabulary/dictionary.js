import { term } from './lexicon.js'

// Keep filenames independent of user input. This hash matches tools/build-ecdict.py.
export function shard(word) {
  let value = 0
  for (const c of word) value = (value * 31 + c.charCodeAt(0)) % 128
  return value.toString(16).padStart(2, '0') + '.bin'
}

// Built-in gzip decoding, with a bounded cache for the lifetime of the service worker.
export function dictionary(read) {
  const recent = new Map()
  async function unpack(file) {
    const response = await read(file)
    if (!response.ok || !response.body) throw Error('词库文件不可用')
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
  }
  async function find(word) {
    const file = shard(word)
    const pending = recent.get(file) || unpack(file)
    recent.delete(file)
    recent.set(file, pending)
    if (recent.size > 4) recent.delete(recent.keys().next().value)
    try {
      const table = await pending
      return Object.hasOwn(table, word) ? table[word] : null
    } catch (error) {
      if (recent.get(file) === pending) recent.delete(file)
      throw error
    }
  }
  return async (raw) => {
    const word = typeof raw === 'string' && term(raw).toLowerCase().replaceAll('’', "'")
    if (!word) return null
    const row = await find(word)
    if (!row) return null
    const [phonetic, translation, lemma] = row
    // Some irregular forms have no meaning beyond "go的过去式".
    if (lemma && /^[a-z'-]+的(?:过去|现在|第三人称|复数|比较级|最高级)/i.test(translation)) {
      const base = await find(lemma)
      if (base) return { phonetic, lemma, translation: translation + '\n' + base[1].split('\n')[0] }
    }
    return { phonetic, translation, lemma }
  }
}
