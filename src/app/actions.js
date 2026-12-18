export function creators(cards) {
  return [...cards]
    .filter(([, d]) => d.quickLabel && d.create)
    .map(([id, d]) => ({
      id,
      label: d.quickLabel,
      create: d.create,
      order: d.order ?? 50,
      keywords: d.keywords,
    }))
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
}
// Commands declare intent. Placement in the UI has a fixed budget independent of module count.
export function catalogue(commands, cards) {
  const all = commands.slice()
  for (const tool of creators(cards))
    all.push({
      id: tool.id + '.create',
      label: tool.label,
      group: 'insert',
      order: tool.order,
      run: tool.create,
      acceptsTarget: true,
      keywords: tool.keywords,
    })
  all.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
  const regular = all.filter((a) => a.group === 'primary').slice(0, 2)
  const pinned = all.find((a) => a.group === 'more' && a.pinned?.())
  const primary = all.filter((a) => regular.includes(a) || a === pinned)
  const insert = all.filter((a) => a.group === 'insert')
  return {
    all,
    primary,
    insert,
    rest: all.filter((a) => !primary.includes(a) && !insert.includes(a)),
  }
}
export function matching(actions, query) {
  const parts = query.trim().toLowerCase().split(/\s+/)
  return actions.filter((a) => {
    const text = [a.label, a.keywords, a.id].join(' ').toLowerCase()
    return parts.every((s) => text.includes(s))
  })
}
export function destination({ panel, selection, menu, point }) {
  return panel || selection || menu || point
}
