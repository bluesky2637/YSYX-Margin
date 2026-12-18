import test from 'node:test'
import assert from 'node:assert/strict'
import { prefKey } from './terms.js'
test('browser action injects a read-only script only on explicit external clicks', async () => {
  let handle,
    state = {},
    injections = []
  const later = globalThis.setTimeout
  try {
    globalThis.setTimeout = () => 0
    globalThis.chrome = {
      storage: {
        local: { get: async () => state, set: async (patch) => Object.assign(state, patch) },
      },
      action: { onClicked: { addListener: (fn) => (handle = fn) }, setBadgeText: async () => {} },
      scripting: { executeScript: async (options) => injections.push(options) },
    }
    await import('./action.js')
    assert.equal(injections.length, 0)
    await handle({ id: 8, url: 'https://ysyx.oscc.cc/docs/2407/d/5.html' })
    assert.equal(state[prefKey], false)
    await handle({ id: 9, url: 'chrome://extensions/' })
    assert.equal(injections.length, 0)
    await handle({ id: 10, url: 'https://example.org/a' })
    assert.deepEqual(injections, [{ target: { tabId: 10 }, files: ['recall.reader.js'] }])
    state['margin7:off'] = ['recall']
    await handle({ id: 12, url: 'https://example.org/b' })
    assert.equal(injections.length, 1)
  } finally {
    globalThis.setTimeout = later
    delete globalThis.chrome
  }
})
