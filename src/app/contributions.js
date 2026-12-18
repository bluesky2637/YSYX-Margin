import { check } from '../data/model.js'
// Every registration and its cleanup belong to a single module activation.
export function contributions() {
  const cap = new Map(),
    cards = new Map(),
    commands = [],
    inputs = [],
    selections = [],
    hooks = []
  function bind(m, scope) {
    const addTo = (list, v) => {
      list.push(v)
      scope.add(() => {
        const index = list.indexOf(v)
        if (index !== -1) list.splice(index, 1)
      })
    }
    const expose = (map, key, value) => {
      check(!map.has(key), '重复注册 ' + key)
      map.set(key, value)
      scope.add(() => map.delete(key))
    }
    return {
      command: (action) => {
        const id = m.id + '.' + action.id
        check(!commands.some((item) => item.id === id), '重复命令 ' + id)
        addTo(commands, { order: 50, group: 'more', ...action, id, owner: m.id })
      },
      provide: (k, v) => expose(cap, k, v),
      use: (k) => cap.get(k),
      card: (def) => expose(cards, m.id, def),
      input: (type, fn, priority = 0) => addTo(inputs, { type, fn, priority }),
      onSelection: (action) => addTo(selections, action),
      selectionActions: () => selections.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
      refresh: (fn) => addTo(hooks, fn),
    }
  }
  return { cap, cards, commands, inputs, hooks, bind }
}
