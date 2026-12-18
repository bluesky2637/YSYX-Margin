// References, not duplicate preferences. Absent modules contribute no controls.
const quick = [
  ['workspace', 'mode'],
  ['reading', 'mode'],
  ['space', 'expandFocus'],
  ['space', 'afterExpand'],
  ['space', 'collapseView'],
  ['writing', 'doubleAnchor'],
  ['recall', 'position'],
]

export function shortcuts(groups) {
  const byId = new Map(groups.map((g) => [g.id, g]))
  return quick.flatMap(([owner, id]) => {
    const group = byId.get(owner)
    return group?.display.fields[id] ? [[group, id]] : []
  })
}

// Anything not promoted stays reachable, including new module-specific widths.
export function sections(group) {
  const { fields, common = Object.keys(fields) } = group.display
  const visible = new Set(common.filter((id) => Object.hasOwn(fields, id)))
  return {
    primary: [...visible],
    advanced: Object.keys(fields).filter((id) => !visible.has(id)),
  }
}
