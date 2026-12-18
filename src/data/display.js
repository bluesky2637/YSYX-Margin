import { isColor } from './mark-style.js'
const accepts = (field, v) =>
  typeof v === 'string' && (field.type === 'color' ? isColor(v) : Object.hasOwn(field.choices, v))
import { DB } from './model.js'

// One storage key per choice. Different tabs can update unrelated fields without racing.
export function preferences(modules, storage, notify) {
  const values = new Map(),
    fields = new Map()
  for (const m of modules)
    for (const [id, f] of Object.entries(m.display?.fields || {})) {
      const key = DB + 'display:' + m.id + ':' + id
      fields.set(key, { ...f, owner: m.id, id })
      values.set(key, f.initial)
    }
  const read = (owner) =>
    Object.fromEntries(
      [...fields].filter(([, f]) => f.owner === owner).map(([k, f]) => [f.id, values.get(k)]),
    )
  function apply(edits) {
    const touched = new Set()
    for (const [k, v] of Object.entries(edits)) {
      const f = fields.get(k)
      if (!f) continue
      const valid = accepts(f, v) ? v : f.initial
      if (values.get(k) === valid) continue
      values.set(k, valid)
      touched.add(f.owner)
    }
    if (touched.size) notify(touched)
  }
  const changed = (delta, area) => {
    if (area !== 'local') return
    const patch = {}
    for (const k of Object.keys(delta)) if (fields.has(k)) patch[k] = delta[k].newValue
    apply(patch)
  }
  let writes = Promise.resolve()
  function set(owner, edits) {
    const patch = {}
    for (const [id, v] of Object.entries(edits)) {
      const k = DB + 'display:' + owner + ':' + id
      if (!fields.has(k) || !accepts(fields.get(k), v)) throw Error('无效的显示选项')
      patch[k] = v
    }
    const job = writes.then(async () => {
      await storage.local.set(patch)
      apply(patch)
    })
    writes = job.catch(() => {})
    return job
  }
  async function reload() {
    const keys = [...fields.keys()]
    const current = await storage.local.get(keys)
    apply(Object.fromEntries(keys.map((k) => [k, current[k]])))
  }
  return {
    read,
    set,
    reload,
    async start() {
      storage.onChanged.addListener(changed)
      await reload()
    },
    stop() {
      storage.onChanged.removeListener(changed)
    },
  }
}
