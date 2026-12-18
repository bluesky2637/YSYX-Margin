import { btn, el, protectUnsaved } from '../../surfaces/dom.js'

// The owner decides which record to create or correct. This module owns the
// save boundary shared by definition drafts and editable vocabulary cards.
export function draftActions(c, box, writer, options) {
  const auto = () => c.display().draftExit !== 'manual'
  const row = el('div', box, 'draft-actions')
  const hint = () => (auto() ? '点到外面自动保存' : '手动保存，点到外面保留编辑')
  const status = el('small', row, '', hint())
  status.setAttribute('role', 'status')
  let base = options.create ? null : options.record
  let pending,
    removing = false,
    interaction = 0
  const panel = box.parentElement
  function interact() {
    interaction++
  }
  panel.addEventListener('pointerdown', interact, true)
  panel.addEventListener('keydown', interact, true)
  const busy = () => !!pending || removing
  const changed = options.onChange
  options.onChange = () => {
    if (!busy() && !status.classList.contains('write-error') && status.textContent !== hint())
      status.textContent = hint()
    changed?.()
  }
  c.onDismiss(protectUnsaved(() => busy() || writer.changed()))
  const done = c.guardPanel(
    async () => {
      if (removing) return false
      if (pending) return pending
      if (!writer.changed()) return true
      if (!auto()) {
        status.textContent = '尚未保存，请点保存或放弃修改'
        return false
      }
      return run(false, true)
    },
    () => c.display().draftExit === 'keep',
  )
  const discard = btn(
    row,
    '放弃修改',
    () => {
      if (!busy() && (!writer.changed() || confirm('确定放弃本次未保存的内容？'))) done()
    },
    '放弃这次输入，保留原记录',
    'draft-discard',
  )
  async function commit(asNew, outside) {
    const started = interaction
    const append = asNew || !base
    status.classList.remove('write-error')
    status.textContent = '保存中…'
    let target = asNew ? null : base
    // An edit can arrive while attachments or storage are pending. After the
    // first successful insert, subsequent writes update that same record.
    do {
      const snapshot = await writer.snapshot(target)
      if (!panel.isConnected || !c.active()) throw Error('当前章节已变化，请回到原章节重试')
      const saved = await options.commit(snapshot, target)
      snapshot.committed(saved)
      base = target = saved
    } while (writer.changed())
    status.textContent = '已保存'
    if (started !== interaction) return false
    if (outside) c.say('释义已自动保存')
    else options.saved?.(append)
    return true
  }
  function run(asNew, outside) {
    if (busy()) return pending || Promise.resolve(false)
    discard.disabled = true
    pending = commit(asNew, outside)
      .catch((error) => {
        status.textContent = '未保存 · ' + error.message + '，请重试'
        status.classList.add('write-error')
        c.say('未保存，编辑内容已保留')
        return false
      })
      .finally(() => {
        pending = null
        discard.disabled = false
      })
    return pending
  }
  return {
    busy,
    async save(asNew = false) {
      if (!busy() && (await run(asNew, false))) done()
    },
    async remove(action) {
      if (busy() || !base) return
      if (writer.changed() && !confirm('放弃未保存的修改，并将这条理解移入回收站？')) return
      removing = true
      try {
        if (await action(base)) done()
      } finally {
        removing = false
      }
    },
  }
}
