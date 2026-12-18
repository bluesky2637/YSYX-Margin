// Each record owns only its own disclosure state. Never rewrite its children.
export function folding({ get, update, finish, onExpand }) {
  const pending = new Map()
  function set(id, collapsed) {
    if (pending.has(id)) return pending.get(id)
    const task = (async () => {
      if (!(await finish())) return false
      // Finishing an edit can change the revision, layout, or remove the card.
      const current = get(id)
      if (!current || current.deletedAt) return false
      if (!!current.layout.collapsed !== collapsed) {
        const layout = collapsed ? current.layout : (onExpand?.(current) ?? current.layout)
        await update(current, { layout: { ...layout, collapsed } })
      }
      return true
    })().finally(() => pending.delete(id))
    pending.set(id, task)
    return task
  }
  return set
}
