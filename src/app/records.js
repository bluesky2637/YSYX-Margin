import { uid, check, fields } from '../data/model.js'
import { blankNotes } from './blank-notes.js'
import { trashService } from './trash.js'
export function recordService({ store, descriptor, currentPage, reveal, render, say, fail }) {
  const blanks = blankNotes(store, render)
  const get = (id) => store.map.get(id) || blanks.get(id)
  const data = () => [...store.map.values()]
  const trash = trashService({
    get,
    patch: (n, fields) => store.patch(n, fields, undefined, true),
    notify: say,
  })
  function assertPayload(n) {
    const m = descriptor(n.kind)
    if (n.schemaVersion === 1 && m?.validate)
      check(m.validate(n.payload), '不支持的内容格式 · ' + m.label)
  }
  async function update(n, patch, asset, session) {
    if (patch.payload) {
      assertPayload({ ...n, payload: patch.payload })
      const summary = descriptor(n.kind)?.summary
      if (summary) patch.summary = summary(patch.payload).slice(0, 300)
    }
    if (blanks.get(n.id)) return blanks.write(n, patch, asset, session)
    return store.patch(n, patch, asset, false, session)
  }
  function change(n, fields) {
    return update(n, fields).catch(fail)
  }
  function remove(n) {
    if (blanks.discard(n.id)) return
    return trash.remove(n).catch(fail)
  }
  function adjust(n, values) {
    return change(n, { layout: { ...n.layout, ...values } })
  }
  async function add(m, payload, where, asset, provisional = false) {
    const page = currentPage()
    check(
      page && page === location.pathname && (!where.page || where.page === page),
      '页面已变化，请重新选择',
    )
    const n = {
      id: uid(),
      kind: m.id,
      page,
      schemaVersion: 1,
      payload,
      layout: {
        width: 250,
        side: 'right',
        dx: 0,
        dy: 0,
        manual: false,
        compact: null,
        plain: true,
      },
      extensions: {},
      ...where,
      assetIds: [],
      summary: (m.summary?.(payload) || where.anchor?.exact || m.label).slice(0, 300),
      deletedAt: 0,
      conflict: false,
    }
    assertPayload(n)
    const stored = provisional
      ? blanks.stage(n)
      : await store.commit({ op: 'create', note: n, asset })
    if (stored.page === currentPage()) reveal(stored.id)
    return stored
  }

  function restoreVersion(n, v) {
    return store.patch(
      n,
      Object.fromEntries(fields.map((k) => [k, k === 'deletedAt' ? 0 : v[k]])),
      undefined,
      true,
    )
  }
  return {
    get,
    data,
    blanks,
    add,
    update,
    adjust,
    remove,
    change,
    trash,
    assertPayload,
    restoreVersion,
    versions: (id) => store.history(id),
  }
}
