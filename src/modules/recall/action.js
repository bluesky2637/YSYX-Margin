import { onAction } from '../../background/actions.js'
import { prefKey } from './terms.js'
import { PREF } from '../../data/model.js'
// Invoked only by clicking the browser's extension button.
onAction(0, async (tab) => {
  const id = tab.id
  if (id == null) return
  async function badge(text) {
    await chrome.action.setBadgeText({ tabId: id, text })
    setTimeout(() => chrome.action.setBadgeText({ tabId: id, text: '' }).catch(() => {}), 2000)
  }
  try {
    const state = await chrome.storage.local.get([PREF, prefKey])
    if (state[PREF]?.includes('recall')) return badge('停用')
    if (tab.url?.startsWith('https://ysyx.oscc.cc/docs/')) {
      const next = state[prefKey] === false
      await chrome.storage.local.set({ [prefKey]: next })
      return badge(next ? '开' : '关')
    }
    if (!/^https?:\/\//.test(tab.url || '')) return badge('—')
    await chrome.scripting.executeScript({ target: { tabId: id }, files: ['recall.reader.js'] })
  } catch {
    return badge('—')
  }
})
