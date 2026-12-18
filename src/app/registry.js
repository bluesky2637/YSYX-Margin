export function order(modules) {
  const known = new Map(),
    ordered = [],
    visiting = new Set(),
    done = new Set()
  for (const m of modules) {
    if (!/^[a-z][a-z0-9-]*$/.test(m.id) || known.has(m.id)) throw Error('重复或无效模块 ID ' + m.id)
    known.set(m.id, m)
  }
  function visit(m) {
    if (done.has(m.id)) return
    if (visiting.has(m.id)) throw Error('模块循环依赖 ' + m.id)
    visiting.add(m.id)
    for (const id of [...(m.requires || []), ...(m.optional || [])])
      if (known.has(id)) visit(known.get(id))
    visiting.delete(m.id)
    done.add(m.id)
    ordered.push(m)
  }
  modules.forEach(visit)
  return ordered
}
export function scope() {
  const stack = []
  return {
    on(target, type, fn, capture = false) {
      target.addEventListener(type, fn, capture)
      stack.push(() => target.removeEventListener(type, fn, capture))
    },
    add(fn) {
      stack.push(fn)
    },
    stop() {
      for (const f of stack.splice(0).reverse())
        try {
          f()
        } catch (e) {
          console.warn(e)
        }
    },
  }
}
export class Registry {
  constructor(mods, make) {
    this.modules = order(mods)
    this.make = make
    this.live = new Map()
    this.errors = new Map()
  }
  stop() {
    for (const s of [...this.live.values()].reverse()) s.stop()
    this.live.clear()
    this.errors.clear()
  }
  run(off) {
    this.stop()
    for (const m of this.modules) {
      if (off.includes(m.id)) continue
      const needs = (m.requires || []).filter((k) => !this.live.has(k))
      if (needs.length) {
        this.errors.set(m.id, '需要 ' + needs.join(', '))
        continue
      }
      const s = scope()
      try {
        m.activate(this.make(m, s))
        this.live.set(m.id, s)
      } catch (e) {
        s.stop()
        this.errors.set(m.id, e.message)
      }
    }
  }
}
