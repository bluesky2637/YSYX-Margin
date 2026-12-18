// Soft deletion is an operation on one versioned record, not on a word or a group of edges.
export function trashService({ get, patch, notify, clock = Date.now }) {
  const mutating = new Set()
  async function change(snapshot, deletedAt) {
    if (!snapshot || mutating.has(snapshot.id)) return
    const current = get(snapshot.id)
    if (
      !current ||
      current.revision !== snapshot.revision ||
      current.kind !== snapshot.kind ||
      !!current.deletedAt === !!deletedAt
    ) {
      notify('记录已变化，请刷新后重试')
      return
    }
    mutating.add(current.id)
    try {
      return await patch(current, { deletedAt })
    } finally {
      mutating.delete(current.id)
    }
  }
  async function restore(snapshot) {
    const record = await change(snapshot, 0)
    if (record) notify('已恢复')
    return record
  }
  async function remove(snapshot, label) {
    const removed = await change(snapshot, clock())
    if (removed && label)
      notify(label + '已移入回收站', { label: '撤销删除', run: () => restore(removed) })
    return removed
  }
  return { remove, restore }
}
