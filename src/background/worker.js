import { command } from './actions.js'
import {
  DB,
  REC,
  FILE,
  HIST,
  PREF,
  check,
  validAsset,
  id,
  merge,
  uid,
  validate,
} from '../data/model.js'
import { vaultService } from '../vault/service.js'
// IndexedDB must belong to the extension origin, never to a lecture page.
const extension = chrome.runtime.getURL?.('')?.startsWith('chrome-extension://')
const vault = extension ? vaultService(chrome) : null
const db = vault?.repo || chrome.storage.local
// One queue for every tab. Each mutation commits record, history and new attachment together.
async function execute(m) {
  if (m.op === 'storage.ready') return true
  if (m.op === 'storage.status') return vault?.status() || null
  if (m.op === 'storage.open') {
    await chrome.runtime.openOptionsPage()
    return true
  }
  if (m.op === 'storage.asset' || m.op === 'storage.history') {
    check(id(m.id))
    const key = (m.op === 'storage.asset' ? FILE : HIST) + m.id
    return (await db.get([key]))[key] ?? null
  }
  if (m.op === 'prefs') {
    check(Array.isArray(m.off) && m.off.every(id))
    await chrome.storage.local.set({ [PREF]: m.off })
    return true
  }
  if (m.op === 'restore') {
    const k = DB + 'stage:' + m.token
    check(id(m.token))
    const pack = (await chrome.storage.local.get([k]))[k]
    check(
      pack?.version === 7 &&
        Array.isArray(pack.records) &&
        pack.assets &&
        typeof pack.assets === 'object',
    )
    const existing = await db.get(pack.records.map((n) => REC + validate(n).id))
    let added = 0,
      skipped = 0
    const write = {},
      remap = new Map()
    for (const n of pack.records) {
      const key = REC + n.id
      if (existing[key] || write[key]) {
        skipped++
        continue
      }
      n.assetIds = n.assetIds.map((old) => {
        check(Object.hasOwn(pack.assets, old), '备份缺少附件')
        if (!remap.has(old)) {
          const fresh = uid()
          write[FILE + fresh] = validAsset(pack.assets[old])
          remap.set(old, fresh)
        }
        return remap.get(old)
      })
      write[key] = { ...n, revision: 1 }
      added++
    }
    if (added) await db.set(write)
    return { added, skipped }
  }
  const creating = m.op === 'create'
  check(creating || m.op === 'patch')
  const key = creating ? m.note.id : m.base.id
  check(id(key))
  const rec = REC + key,
    hk = HIST + key
  const read = await db.get([rec, hk]),
    current = read[rec],
    extra = {}
  const changes = creating ? m.note : m.patch
  if (Array.isArray(m.asset?.items)) {
    check(creating || (current && Array.isArray(m.base.assetIds)))
    const available = new Set(creating ? [] : m.base.assetIds)
    changes.assetIds = m.asset.items.map((item) => {
      if (item.ref != null) {
        check(id(item.ref) && available.has(item.ref), '原附件不存在')
        return item.ref
      }
      const key = uid()
      extra[FILE + key] = validAsset(item.data)
      return key
    })
  } else if (m.asset != null) {
    const a = uid()
    extra[FILE + a] = validAsset(m.asset)
    changes.assetIds = [a]
  } else if (creating) check(!changes.assetIds.length)
  else if (changes.assetIds) {
    check(Array.isArray(changes.assetIds) && changes.assetIds.every(id))
    const refs = changes.assetIds.map((x) => FILE + x),
      files = await db.get(refs)
    check(
      refs.every((k) => files[k]),
      '原附件不存在',
    )
  }
  let out
  if (creating) {
    check(!current)
    const now = Date.now()
    out = {
      before: null,
      after: validate({ ...m.note, createdAt: now, updatedAt: now, contentAt: now, revision: 1 }),
    }
  } else {
    check(current, '笔记不存在')
    out = merge(current, m.base, changes, m.strict)
  }
  if (out.noChange) return out
  if (out.before) extra[hk] = [current, ...(read[hk] || [])].slice(0, 10)
  await db.set({ ...extra, [REC + out.after.id]: out.after })
  return out
}
let queue = Promise.resolve()
function enqueue(fn) {
  const job = queue.then(fn)
  queue = job.catch(() => {})
  return job
}
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return
  const admin = vault && sender.url === chrome.runtime.getURL('storage.html')
  if (!admin && m?.op?.startsWith('vault.')) return
  if (!admin && !sender.url?.startsWith('https://ysyx.oscc.cc/docs/')) return
  // Read-only status and manual verification use the directory queue. Do not
  // occupy the mutation queue while waiting for a filesystem stream to close.
  // Connect and detach still serialize against record changes.
  const independent = admin && (m?.op === 'vault.status' || m?.op === 'vault.backup')
  const readIndex = !admin && m?.op === 'index.query' && command(m.op)
  const job = readIndex
    ? Promise.resolve(vault?.ready()).then(() => readIndex(m, sender))
    : independent
      ? vault.ready().then(() => vault.admin(m))
      : enqueue(async () => {
          await vault?.repo.start()
          if (admin) return vault.admin(m)
          if (m.op === 'create' || m.op === 'patch' || m.op === 'restore')
            await vault?.requireDirectory()
          const handler = command(m?.op)
          return handler ? handler(m, sender) : execute(m)
        })
  job.then(
    (data) => reply({ data }),
    (e) => reply({ error: e.message || '本地写入失败' }),
  )
  return true
})
if (vault) {
  const wake = () => enqueue(vault.resume).catch(console.error)
  chrome.alarms.onAlarm.addListener((a) => {
    if (a.name === vault.alarm) wake()
  })
  chrome.runtime.onStartup.addListener(wake)
  chrome.runtime.onInstalled.addListener(({ reason, previousVersion }) => {
    enqueue(async () => {
      await vault.resume()
      if (
        reason === 'install' ||
        (reason === 'update' && previousVersion !== chrome.runtime.getManifest().version)
      ) {
        const info = await vault.status()
        if (info.locked) await chrome.runtime.openOptionsPage()
      }
    }).catch(console.error)
  })
  wake()
}
