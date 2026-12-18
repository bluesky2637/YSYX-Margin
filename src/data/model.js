import { validWriting } from './writing.js'
import { validHeight } from './viewport.js'
export const DB = 'margin7:',
  REC = DB + 'r:',
  FILE = DB + 'a:',
  HIST = DB + 'h:',
  PREF = DB + 'off'
export const fields = [
  'anchor',
  'layout',
  'payload',
  'extensions',
  'assetIds',
  'summary',
  'deletedAt',
  'conflict',
]
export const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
export const uid = () => crypto.randomUUID()
export const check = (ok, msg = '记录或备份格式不正确') => {
  if (!ok) throw Error(msg)
}
export const id = (x) => typeof x === 'string' && /^[a-z0-9_-]{1,96}$/i.test(x)
const str = (x) => typeof x === 'string'
const obj = (x) => x && typeof x === 'object' && !Array.isArray(x)
export function validate(n) {
  check(
    obj(n) &&
      id(n.id) &&
      id(n.kind) &&
      str(n.page) &&
      n.page.startsWith('/docs/') &&
      new URL(n.page, 'https://ysyx.oscc.cc').pathname === n.page,
  )
  check(
    obj(n.anchor) &&
      str(n.anchor.q) &&
      str(n.anchor.head) &&
      (['block', 'range'].includes(n.anchor.type) ||
        (n.anchor.type === 'page' &&
          n.anchor.head === '' &&
          n.anchor.q === '' &&
          n.anchor.title === '' &&
          Object.keys(n.anchor).length === 4)),
  )
  if (n.anchor.type === 'range')
    check(
      obj(n.anchor.end) &&
        str(n.anchor.exact) &&
        n.anchor.exact.length > 0 &&
        Number.isInteger(n.anchor.offset),
    )
  check(
    str(n.summary) &&
      obj(n.payload) &&
      obj(n.extensions) &&
      Array.isArray(n.assetIds) &&
      n.assetIds.every(id) &&
      Number.isSafeInteger(n.schemaVersion) &&
      n.schemaVersion >= 1,
  )
  if ((n.kind === 'space' || n.payload.writing === true) && n.schemaVersion === 1)
    check(validWriting(n.payload, n.assetIds.length), '留白正文与附件不一致')
  const l = n.layout
  check(
    obj(l) &&
      ['left', 'right'].includes(l.side) &&
      [l.dx, l.dy, l.width].every(Number.isFinite) &&
      l.width >= 60 &&
      l.width <= 3000,
  )
  if (l.viewportHeight != null) check(validHeight(l.viewportHeight))
  if (l.layer != null) {
    const t = l.layer
    check(
      obj(t) &&
        (t.id === null || id(t.id)) &&
        [t.x, t.y, t.span].every(Number.isFinite) &&
        t.x >= 0 &&
        t.x <= 1 &&
        Math.abs(t.y) < 1000000 &&
        t.span >= 0 &&
        (t.side == null || t.side === 0 || t.side === 1) &&
        (t.token == null || id(t.token)) &&
        (t.fit == null || typeof t.fit === 'boolean') &&
        (t.widthMode == null || id(t.widthMode)) &&
        (t.placed == null || typeof t.placed === 'boolean') &&
        (t.order == null || Number.isFinite(t.order)) &&
        (t.rest == null || (Number.isFinite(t.rest) && t.rest > 0)) &&
        (t.inset == null || (Number.isFinite(t.inset) && t.inset >= 0)),
    )
  }
  if (l.pairs != null) {
    check(Array.isArray(l.pairs))
    for (const g of l.pairs) {
      check(
        obj(g) &&
          Number.isFinite(g.y) &&
          g.y >= 0 &&
          g.y < 1000000 &&
          (g.inset == null || (Number.isFinite(g.inset) && g.inset >= 0)) &&
          Array.isArray(g.members) &&
          g.members.length === 2 &&
          g.members.every((m) => obj(m) && id(m.id) && (m.token === null || id(m.token))) &&
          g.members[0].id !== g.members[1].id,
      )
    }
  }
  if (l.compact != null)
    check(
      obj(l.compact) &&
        [l.compact.dy, l.compact.x, l.compact.width].every(Number.isFinite) &&
        l.compact.width >= 60,
    )
  check(
    Number.isFinite(n.deletedAt) &&
      Number.isSafeInteger(n.revision) &&
      Number.isFinite(n.updatedAt) &&
      (n.createdAt == null || Number.isFinite(n.createdAt)) &&
      (n.contentAt == null || Number.isFinite(n.contentAt)),
  )
  return n
}
export function validAsset(data) {
  check(str(data) && data.length > 0 && data.length <= 18 * 1024 * 1024, '附件为空或过大')
  return data
}
export function merge(current, base, patch, strict = false) {
  const keys = Object.keys(patch)
  check(keys.every((k) => fields.includes(k)) && base.id === current.id)
  if (keys.every((k) => equal(current[k], patch[k]))) return { after: current, noChange: true }
  const now = Date.now()
  const edited = ['payload', 'assetIds'].some(
    (k) => keys.includes(k) && !equal(current[k], patch[k]),
  )
  const contentAt = edited ? now : (current.contentAt ?? current.updatedAt)
  const stale = current.revision !== base.revision
  const collide =
    stale &&
    (current.deletedAt ||
      keys.includes('deletedAt') ||
      keys.some((k) => !equal(current[k], base[k]) && !equal(current[k], patch[k])))
  if (collide) {
    check(
      !strict && (keys.includes('payload') || keys.includes('assetIds')),
      '另一标签页已更新，请核对后重试',
    )
    return {
      fork: true,
      before: null,
      after: validate({
        ...current,
        ...patch,
        id: uid(),
        conflict: true,
        createdAt: now,
        deletedAt: 0,
        layout: { ...current.layout, manual: false },
        updatedAt: now,
        contentAt,
        revision: 1,
      }),
    }
  }
  return {
    before: current,
    after: validate({
      ...current,
      ...patch,
      createdAt: current.createdAt ?? current.contentAt ?? current.updatedAt,
      updatedAt: now,
      contentAt,
      revision: current.revision + 1,
    }),
  }
}
