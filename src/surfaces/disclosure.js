import { btn } from './dom.js'

// Reuse the same accessible control for individual cards and containers.
export function disclosure(parent, id, set, label, cls) {
  let expanded
  const button = btn(parent, '', () => set(id, expanded), '', cls)
  return (collapsed) => {
    if (expanded === !collapsed) return
    expanded = !collapsed
    const action = collapsed ? '展开' : '收起'
    button.textContent = action
    button.title = action + label
    button.setAttribute('aria-expanded', String(!collapsed))
  }
}
