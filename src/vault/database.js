import Dexie from 'dexie'
import { REC, FILE, HIST, check, uid } from '../data/model.js'

import { prefKey } from './keys.js'
const isRow = (k) => [REC, FILE, HIST].some((prefix) => k.startsWith(prefix))
const length = (value) => new TextEncoder().encode(JSON.stringify(value)).length
export function openVault() {
  const db = new Dexie('YSYX-Margin')
  db.version(1).stores({ rows: 'key,page,kind', pending: 'id', meta: '' })
  return db
}
export async function readSettings(local) {
  const keys = local.getKeys ? await local.getKeys() : Object.keys(await local.get(null))
  const names = keys.filter(prefKey).sort()
  const prefs = await local.get(names)
  return Object.fromEntries(names.filter((k) => Object.hasOwn(prefs, k)).map((k) => [k, prefs[k]]))
}

// Only the background worker mutates records. One transaction persists the
// document, its history, original media, pending work and the tab notification.
export function repository(db, local, schedule) {
  const { rows, meta, pending } = db
  let ready
  async function publish() {
    const out = await meta.get('publish')
    if (!out) return
    const data = { ...out.settings }
    for (const row of await rows.bulkGet(out.keys)) data[row.key] = row.value
    if (Object.keys(data).length) await local.set(data)
    await meta.delete('publish')
  }
  async function commit(values, settings = {}, binding, initial = false) {
    const keys = Object.keys(values)
    const changes = keys.filter((k) => k.startsWith(REC))
    await db.transaction('rw', rows, meta, pending, async () => {
      let total = (await meta.get('size')) || 0
      if (keys.length) {
        const old = await rows.bulkGet(keys)
        await rows.bulkPut(
          keys.map((key, i) => {
            const value = values[key],
              bytes = length(value)
            total += bytes - (old[i]?.bytes || 0)
            return {
              key,
              value,
              bytes,
              ...(key.startsWith(REC) ? { page: value.page, kind: value.kind } : {}),
            }
          }),
        )
        await meta.put(total, 'size')
      }
      if (binding) {
        await meta.put(binding, 'binding')
        await pending.clear()
        await meta.delete('failure')
      }
      const changed = binding ? await rows.where('key').startsWith(REC).primaryKeys() : changes
      if (changed.length)
        await pending.bulkPut(changed.map((k) => ({ id: k.slice(REC.length), token: uid() })))
      if (initial) await meta.put(true, 'imported')
      else if (changes.length || Object.keys(settings).length)
        await meta.put({ keys: changes, settings }, 'publish')
    })
    schedule()
    await publish()
  }
  async function initialize() {
    if (!(await meta.get('imported'))) {
      const all = await local.get(null)
      const old = Object.fromEntries(Object.entries(all).filter(([k]) => isRow(k)))
      await commit(old, {}, null, true)
    }
    await publish()
  }
  async function initialized() {
    if (!ready)
      ready = initialize().catch((e) => {
        ready = null
        throw e
      })
    await ready
  }
  async function start() {
    await initialized()
    await publish()
  }
  async function get(keys) {
    keys = [keys].flat()
    const external = keys.filter((k) => !isRow(k))
    const result = external.length ? await local.get(external) : {}
    for (const item of await rows.bulkGet(keys.filter(isRow)))
      if (item) result[item.key] = item.value
    return result
  }
  async function set(data) {
    if (Object.keys(data).every(isRow)) return commit(data)
    return local.set(data)
  }
  async function attach(binding, pack) {
    const patch = Object.create(null)
    let added = 0
    const empty = !(await rows.where('key').startsWith(REC).count())
    if (pack) {
      for (const [key, v] of Object.entries(pack.values)) {
        const prev = await rows.get(key)
        if (prev) {
          check(
            JSON.stringify(prev.value) === JSON.stringify(v),
            '目录与本机有不同版本，已停止。请先选一个空目录备份本机笔记。',
          )
        } else {
          patch[key] = v
          if (key.startsWith(REC)) added++
        }
      }
    }
    await commit(patch, empty && pack ? pack.settings : {}, binding)
    return added
  }
  return { start, initialized, get, set, attach, db }
}
