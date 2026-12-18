// Persist the content area only. Toolbars and relation labels may wrap independently.
export const minViewport = 44
export const maxViewport = 2400
export const validHeight = (value) =>
  Number.isFinite(value) && value >= minViewport && value <= maxViewport

export function resizeHeight(start, delta, corner, config) {
  const floor = Math.max(minViewport, config.min ?? minViewport)
  const desired = Math.round(start + (corner.includes('n') ? -delta : delta))
  return Math.max(floor, Math.min(maxViewport, desired))
}
