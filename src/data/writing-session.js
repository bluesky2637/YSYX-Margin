// Independent of Tiptap, DOM, paper geometry and card history. Each complete
// revision stores content, searchable text and attachment ordering atomically.
import { equal } from './model.js'
export function writingSession({ write, report, notify, readDraft, waitForFiles, batch, onFork }) {
  let base,
    ownerId,
    timer,
    saving,
    session,
    paused = false,
    serial = 0,
    saved = 0
  const dirty = () => serial !== saved || !!waitForFiles() || !!saving
  const current = (n) =>
    base &&
    base.id === n.id &&
    ((base.revision > 0 && base.revision === n.revision) ||
      (equal(base.assetIds, n.assetIds) &&
        (base.payload.doc === n.payload.doc || equal(base.payload.doc, n.payload.doc))))
  function reset(n) {
    clearTimeout(timer)
    paused = false
    base = n
    ownerId = n.id
    session = {}
    serial = saved = 0
    report(n.revision === 0 ? '空白，离开时取消' : n.payload.doc ? '已保存' : '自动保存')
  }
  function schedule() {
    paused = false
    clearTimeout(timer)
    timer = setTimeout(flush, 380)
  }
  function change(composing) {
    serial++
    clearTimeout(timer)
    report('编辑中')
    if (!composing) schedule()
  }
  async function commit() {
    for (;;) {
      const loading = waitForFiles()
      if (loading) {
        await loading
        continue
      }
      if (serial === saved) return true
      // An earlier write may finish in the middle of the next IME candidate.
      // Let compositionend schedule the committed text. An explicit flush
      // (such as leaving the editor) still drains all pending changes.
      if (paused) return false
      const version = serial,
        origin = base
      const { doc, text } = readDraft()
      const payload = { ...origin.payload, doc, text, writing: true }
      report('保存中')
      const files = await batch(doc, origin)
      const result = await write(origin, { payload }, files?.asset, session)
      files?.committed(result.assetIds)
      base = result
      saved = version
      if (result.id !== origin.id) notify('已保留冲突副本，请在索引中核对')
      if (saved === serial) report(result.revision === 0 ? '空白，离开时取消' : '已保存')
    }
  }
  function flush() {
    paused = false
    clearTimeout(timer)
    if (saving) return saving
    if (!dirty()) return Promise.resolve(true)
    saving = commit()
      .catch((err) => {
        report('未保存 · 点此重试', true)
        notify(err.message)
        return false
      })
      .finally(() => {
        saving = null
        // Keep typing into the fork until all queued edits have drained.
        // Only then may the mounted editor reattach to its original record.
        if (!dirty() && ownerId !== base.id) onFork?.(ownerId, base)
      })
    return saving
  }
  return {
    reset,
    schedule,
    change,
    pause() {
      paused = true
      clearTimeout(timer)
    },
    flush,
    dirty,
    current,
    adopt(n) {
      if (base?.revision === 0 && n.revision) report('已保存')
      base = n
    },
    begin() {
      session = {}
    },
  }
}
