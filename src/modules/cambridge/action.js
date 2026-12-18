import { onAction, onCommand } from '../../background/actions.js'
import { REC, PREF, id } from '../../data/model.js'
import { matchesCard, cleanSelection, lookupURL } from './protocol.js'
const pairKey = (tab) => 'ysyx-dictionary:' + tab
const active = (off) => !off?.includes('cambridge') && !off?.includes('vocabulary')
export async function begin(m, sender) {
  if (!id(m.card) || !Number.isInteger(sender.tab?.id) || sender.frameId > 0)
    throw Error('请从讲义词卡发起查词')
  const page = new URL(sender.url).pathname
  const state = await chrome.storage.local.get([PREF, REC + m.card])
  if (!active(state[PREF]) || !matchesCard(state[REC + m.card], m.word, page))
    throw Error('词卡已变化，请重新查词')
  const tab = await chrome.tabs.create({ url: lookupURL(m.word), openerTabId: sender.tab.id })
  await chrome.storage.session.set({
    [pairKey(tab.id)]: {
      page,
      source: sender.tab.id,
      card: m.card,
      word: m.word,
      until: Date.now() + 30 * 60 * 1000,
    },
  })
  await chrome.action.setTitle?.({
    tabId: tab.id,
    title: '选中一条简短释义，点这里带回 ' + m.word + ' 词卡',
  })
  return true
}
// Runs only on the paired dictionary tab after an explicit toolbar click.
function selectedText() {
  if (location.origin !== 'https://dictionary.cambridge.org') return ''
  const s = window.getSelection()
  if (!s?.rangeCount || s.isCollapsed) return ''
  const text = s.toString().trim()
  if (text && text.length <= 360) return text
  return ''
}
export async function capture(tab) {
  if (!tab.url?.startsWith('https://dictionary.cambridge.org/') || !chrome.storage.session)
    return false
  const k = pairKey(tab.id)
  const pending = (await chrome.storage.session.get(k))[k]
  if (!pending) return false
  const notify = async (text) => {
    await chrome.action.setBadgeText({ tabId: tab.id, text })
    setTimeout(() => chrome.action.setBadgeText({ tabId: tab.id, text: '' }).catch(() => {}), 2500)
  }
  try {
    if (pending.until < Date.now()) {
      await chrome.storage.session.remove(k)
      await notify('过期')
      return true
    }
    const current = await chrome.storage.local.get([PREF, REC + pending.card])
    if (
      !active(current[PREF]) ||
      !matchesCard(current[REC + pending.card], pending.word, pending.page)
    ) {
      await notify('失效')
      return true
    }
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: selectedText,
    })
    const text = cleanSelection(result?.result)
    if (!text) {
      await notify('选短句')
      return true
    }
    const ok = await chrome.tabs.sendMessage(
      pending.source,
      {
        op: 'dictionary.preview',
        card: pending.card,
        page: pending.page,
        word: pending.word,
        text,
      },
      { frameId: 0 },
    )
    if (!ok) throw Error('请回到原讲义')
    await chrome.tabs.update(pending.source, { active: true })
    await notify('已送达')
  } catch {
    await notify('重试')
  }
  return true
}
chrome.tabs?.onRemoved?.addListener((tab) =>
  chrome.storage.session.remove(pairKey(tab)).catch(() => {}),
)
onCommand('dictionary.open', begin)
onAction(20, capture)
