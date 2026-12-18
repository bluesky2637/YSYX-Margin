import { limits, sides } from './ViewportAdapter.js'

// Persist overrides, not viewport-derived pixels. Zero means automatic width.
export function widthPreferences(storage, notify) {
  const key = (s) => 'margin7:workspace:' + s
  const widths = { left: 0, right: 0 },
    previous = { left: 0, right: 0 },
    draft = {}
  let active = true
  const valid = (n) => (Number.isInteger(n) && n >= limits.min && n <= limits.max ? n : 0)
  const load = (side, value) => {
    widths[side] = valid(value?.width)
    previous[side] = valid(value?.previous)
  }
  function changed(delta, area) {
    if (area !== 'local' || !active) return
    for (const side of sides)
      if (delta[key(side)]) {
        touched.add(side)
        load(side, delta[key(side)].newValue)
        notify()
      }
  }
  const touched = new Set()
  storage.onChanged.addListener(changed)
  storage.local
    .get(sides.map(key))
    .then((values) => {
      if (!active) return
      for (const side of sides) if (!touched.has(side)) load(side, values[key(side)])
      notify()
    })
    .catch(() => {})
  function save(side, width, prior) {
    touched.add(side)
    const value = { width, previous: prior }
    load(side, value)
    notify()
    storage.local.set({ [key(side)]: value }).catch(() => notify('未能保存栏宽'))
  }
  return {
    read: () => ({ ...widths, ...draft }),
    preview(side, n) {
      if (n == null) delete draft[side]
      else draft[side] = n
      notify()
    },
    change: (side, n) => save(side, n, widths[side]),
    restore: (side) => save(side, previous[side], 0),
    reset() {
      for (const side of sides) save(side, 0, 0)
    },
    dispose() {
      active = false
      storage.onChanged.removeListener(changed)
    },
  }
}
