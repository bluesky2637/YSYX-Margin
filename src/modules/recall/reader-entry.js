import { reader } from './reader.js'
import { collect } from './terms.js'
import { DB, REC, PREF } from '../../data/model.js'
const slot = '__ysyxMarginReader'
async function toggle() {
  if (globalThis[slot]) {
    globalThis[slot]()
    return
  }
  if (!document.body || location.href.startsWith('https://ysyx.oscc.cc/docs/')) return
  const host = document.createElement('margin-review')
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483646;pointer-events:none'
  const ui = host.attachShadow({ mode: 'closed' })
  document.body.append(host)
  const prefix = DB + 'display:'
  const relevant = (k) =>
    k === PREF ||
    k.startsWith(REC) ||
    k.startsWith(prefix + 'recall:') ||
    k.startsWith(prefix + 'vocabulary:')
  let prefs = {},
    wordPrefs = {}
  const engine = reader(ui, { hover: false, settings: () => prefs, wordStyle: () => wordPrefs })
  const status = document.createElement('div')
  status.style.cssText =
    'position:fixed;bottom:20px;right:20px;background:#164840;color:#fff;border-radius:10px;padding:10px 15px;font:14px/1.6 system-ui'
  ui.append(status)
  let delay,
    notice,
    disposed = false,
    terms = new Map(),
    revision = 0
  const startURL = location.href
  function scan() {
    if (disposed) return
    if (location.href !== startURL) {
      stop()
      return
    }
    return engine.scan([document.querySelector('main,article') || document.body], terms)
  }
  const watch = new MutationObserver(() => {
    clearTimeout(delay)
    delay = setTimeout(scan, 320)
  })
  async function load() {
    const db = chrome.storage.local,
      version = ++revision
    const state = db.getKeys
      ? await db.get((await db.getKeys()).filter(relevant))
      : await db.get(null)
    if (disposed || revision !== version) return
    const off = state[PREF] || []
    if (off.includes('recall')) return stop()
    const loadStyle = (id, hue, pattern, line) => {
      const values = { hue, pattern, line, weight: '1' }
      for (const k of Object.keys(values)) values[k] = state[prefix + id + ':' + k] ?? values[k]
      return values
    }
    prefs = loadStyle('recall', '#168977', 'dotted', 'soft')
    wordPrefs = loadStyle('vocabulary', '#4774bf', 'solid', 'medium')
    for (const k of ['limit', 'context', 'order']) prefs[k] = state[prefix + 'recall:' + k]
    terms = collect(
      Object.keys(state)
        .filter((k) => k.startsWith(REC))
        .map((k) => state[k]),
      { vocabulary: !off.includes('vocabulary') && state[prefix + 'recall:words'] !== 'no' },
    )
    const count = scan()
    status.textContent = count
      ? '回看已开启 · ' + count + ' 处匹配，点击标记查看'
      : '回看已开启 · 本页暂未匹配已记术语'
    clearTimeout(notice)
    notice = setTimeout(() => (status.hidden = true), 3000)
  }
  function sync(delta, area) {
    if (area === 'local' && Object.keys(delta).some(relevant)) load().catch(stop)
  }
  function stop() {
    disposed = true
    delete globalThis[slot]
    watch.disconnect()
    clearTimeout(delay)
    clearTimeout(notice)
    engine.dispose()
    host.remove()
    window.removeEventListener('pagehide', stop)
    window.removeEventListener('popstate', stop)
    chrome.storage.onChanged.removeListener?.(sync)
  }
  globalThis[slot] = stop
  window.addEventListener('pagehide', stop)
  window.addEventListener('popstate', stop)
  chrome.storage.onChanged.addListener(sync)
  watch.observe(document.body, { childList: true, subtree: true, characterData: true })
  await load().catch(stop)
}
toggle()
