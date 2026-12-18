import test from 'node:test'
import assert from 'node:assert/strict'
import { matchesCard, cleanSelection } from './protocol.js'
test('explicit dictionary clicks pair each selection with its own source tab and card', async () => {
  const saved = globalThis.chrome,
    later = globalThis.setTimeout
  try {
    let tabId = 80,
      click,
      current = '',
      packets = [],
      visits = [],
      time = Date.now()
    const session = {},
      data = {},
      store = (obj) => ({
        get: async () => obj,
        set: async (p) => Object.assign(obj, p),
        remove: async (k) => delete obj[k],
      })
    globalThis.setTimeout = () => 0
    globalThis.chrome = {
      storage: { local: store(data), session: store(session) },
      action: { onClicked: { addListener: (f) => (click = f) }, setBadgeText: async () => {} },
      tabs: {
        create: async (opts) => {
          visits.push(opts)
          return { id: ++tabId }
        },
        sendMessage: async (id, payload) => {
          packets.push([id, payload])
          return true
        },
        update: async () => {},
      },
      scripting: { executeScript: async () => [{ result: current }] },
    }
    const { begin } = await import('./action.js')
    const page = '/docs/d/1.html'
    for (const [i, word] of ['register', 'trace'].entries()) {
      const id = 'card' + i
      data['margin7:r:' + id] = { kind: 'vocabulary', id, page, payload: { word } }
      await begin({ card: id, word }, { url: 'https://ysyx.oscc.cc' + page, tab: { id: 21 + i } })
    }
    assert.equal(visits.length, 2)
    assert(visits[0].url.endsWith('q=register'))
    assert(!visits[0].url.includes('docs'))
    const url = 'https://dictionary.cambridge.org/dictionary/english-chinese-simplified/trace'
    current = ' '
    await click({ id: 81, url })
    current = '踪迹'
    await click({ id: 82, url: 'https://example.org/' })
    await click({ id: 92, url })
    assert.equal(packets.length, 0)
    await click({ id: 82, url })
    current = '寄存器'
    await click({ id: 81, url })
    assert.deepEqual(
      packets.map(([tab, m]) => [tab, m.card, m.text]),
      [
        [22, 'card1', '踪迹'],
        [21, 'card0', '寄存器'],
      ],
    )
    session['ysyx-dictionary:81'].until = time - 1
    await click({ id: 81, url })
    data['margin7:r:card1'].deletedAt = time
    await click({ id: 82, url })
    assert.equal(packets.length, 2)
    assert(!JSON.stringify(session).includes('踪迹'))
    assert.equal(cleanSelection('X'.repeat(361)), '')
    assert(!matchesCard(data['margin7:r:card1'], 'trace', page))
  } finally {
    globalThis.chrome = saved
    globalThis.setTimeout = later
  }
})
