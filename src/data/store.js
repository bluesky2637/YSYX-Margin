import { compute } from './compute.js'
import { encodeNotes, decodeNotes } from './portable.js'
import { pushUndo } from './history.js'
import { DB, REC, PREF, fields, equal, uid, validAsset } from './model.js'
const db = chrome.storage.local
export async function send(m) {
  const r = await chrome.runtime.sendMessage(m)
  if (!r || r.error) throw Error(r?.error || '请刷新讲义')
  return r.data
}
export class Store {
  map = new Map()
  undo = []
  redo = []
  pending = 0
  constructor(onChange, onPrefs, say) {
    Object.assign(this, { onChange, onPrefs, say })
  }
  merge(n) {
    if (n && (!this.map.has(n.id) || this.map.get(n.id).revision < n.revision)) {
      this.map.set(n.id, n)
      return true
    }
  }
  async start() {
    chrome.storage.onChanged.addListener((delta, area) => {
      if (area !== 'local') return
      let update = false
      for (const [k, { newValue }] of Object.entries(delta)) {
        if (k === PREF) this.onPrefs(newValue || [])
        if (k.startsWith(REC) && this.merge(newValue)) update = true
      }
      if (update) this.onChange()
    })
    return this.load()
  }
  async load() {
    await send({ op: 'storage.ready' })
    const state = db.getKeys
      ? await db.get((await db.getKeys()).filter((k) => k === PREF || k.startsWith(REC)))
      : await db.get(null)
    for (const [k, n] of Object.entries(state)) if (k.startsWith(REC)) this.merge(n)
    return state[PREF] || []
  }
  async commit(m, remember = true, session = null) {
    this.pending++
    try {
      const r = await send(m),
        a = r.after
      if (r.fork) this.say('保留了冲突副本，可在索引中核对')
      if (remember && !r.noChange && location.pathname === a.page) {
        const b = r.before || { ...a, deletedAt: Date.now() }
        const changed = fields.filter((k) => !equal(b[k], a[k]))
        const select = (n) => Object.fromEntries(changed.map((k) => [k, n[k]]))
        pushUndo(
          this.undo,
          {
            id: a.id,
            from: select(b),
            to: select(a),
            revision: a.revision,
            created: !r.before,
            snapshot: r.before ? null : a,
          },
          session,
        )
        this.redo = []
      }
      if (this.merge(a)) this.onChange()
      return a
    } finally {
      this.pending--
    }
  }
  patch(base, patch, asset, strict = false, session = null) {
    return this.commit({ op: 'patch', base, patch, asset, strict }, true, session)
  }
  async travel(back) {
    if (this.pending) return this.say('正在保存，请稍候')
    const [src, dst] = back ? [this.undo, this.redo] : [this.redo, this.undo]
    const h = src.at(-1)
    if (!h) return this.say('暂无可操作的记录')
    const base = this.map.get(h.id),
      expected = back ? h.to : h.from
    if (
      !base ||
      base.page !== location.pathname ||
      (h.created && fields.some((k) => k !== 'deletedAt' && !equal(h.snapshot[k], base[k]))) ||
      Object.keys(expected).some((k) => !equal(base[k], expected[k])) ||
      (base.deletedAt && !('deletedAt' in expected))
    ) {
      src.pop()
      return this.say('已跳过其他标签页修改过的记录')
    }
    const changed = await this.commit(
      { op: 'patch', base, patch: back ? h.from : h.to, strict: true },
      false,
    )
    h.revision = changed.revision
    src.pop()
    dst.push(h)
    this.say(back ? '已撤销' : '已重做')
  }
  async asset(id) {
    return send({ op: 'storage.asset', id })
  }
  async history(id) {
    return (await send({ op: 'storage.history', id })) || []
  }
  async export() {
    await this.load()
    const records = [...this.map.values()]
    const assets = Object.create(null)
    for (const id of new Set(records.flatMap((n) => n.assetIds)))
      assets[id] = validAsset(await this.asset(id))
    const url = URL.createObjectURL(
      await compute('encode', { version: 7, records, assets }, encodeNotes),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'YSYX-7-' + Date.now() + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
  async restore(file, validateModule) {
    const data = await compute('decode', file, decodeNotes)
    for (let i = 0; i < data.records.length; i++) {
      if (i && i % 128 === 0) await new Promise((resolve) => setTimeout(resolve, 0))
      validateModule(data.records[i])
    }
    const skip = data.records.filter((n) => this.map.has(n.id)).length
    if (
      !confirm(
        '准备恢复 ' + (data.records.length - skip) + ' 条，跳过 ' + skip + ' 条已有笔记。继续吗？',
      )
    )
      return
    const token = uid(),
      key = DB + 'stage:' + token
    try {
      await db.set({ [key]: data })
      const r = await send({ op: 'restore', token })
      this.say('已恢复 ' + r.added + ' 条，跳过 ' + r.skipped + ' 条')
    } finally {
      await db.remove(key)
    }
  }
}
