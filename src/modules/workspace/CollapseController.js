import { available, opposite } from './ViewportAdapter.js'

// Suppression on a portrait screen is temporary. Only deliberate clicks change closed.
export function collapseController() {
  let mode = 'original',
    previous = 'original',
    preferred = 'right'
  const closed = { left: false, right: false }
  const setMode = (next) => {
    if (mode === next) return
    if (next === 'focus') previous = mode
    else if (mode !== 'focus' || previous !== next) {
      closed.left = closed.right = false
      preferred = next === 'left' ? 'left' : 'right'
    }
    mode = next
  }
  function toggle(side, shown) {
    if (!available(mode, side)) return
    closed[side] = shown
    preferred = shown ? opposite(side) : side
  }
  function reveal(side) {
    closed[side] = false
    preferred = side
  }
  return {
    setMode,
    toggle,
    reveal,
    get previous() {
      return previous
    },
    state: () => ({ mode, preferred, closed: { ...closed } }),
  }
}
