import { layoutMode, LayoutManager } from './LayoutManager.js'
import { pairSlots, pairBoxes, narrowStack } from './PairLayout.js'
import { newPlacement } from './Placement.js'
import { initialWidth, widthFor } from './CardWidth.js'
import { sideWidth } from './Geometry.js'

// Each region owns its projection and previous measurements. No DOM or storage.
export class PaperLayout {
  mode = ''
  manager = LayoutManager('flow')
  slots = new Map()
  boxes = []
  lastRow = 0
  sync(layout, children, fallback) {
    const mode = layoutMode(layout, fallback)
    if (this.mode !== mode) {
      this.mode = mode
      this.manager = LayoutManager(mode)
    }
    this.slots = pairSlots(layout.pairs, children)
    this.boxes = this.boxes.filter((box) => children.has(box.id))
  }
  width(span, preferred, n) {
    if (!this.manager.fixed && (this.slots.has(n.id) || n.layout.layer?.side != null))
      return sideWidth(span)
    const layer = n.layout.layer
    if (layer?.span) return Math.min(preferred, this.manager.width(span, preferred))
    return this.manager.width(span, widthFor(layer?.widthMode, span, preferred))
  }
  prepare(where, prefs, span, kind) {
    where = initialWidth(where, prefs, kind)
    if (!this.manager.fixed)
      return newPlacement(where, prefs, this.boxes, span, this.manager.project)
    // A sorted grid has no free coordinates. A continuation goes after its final row.
    const { layout } = where
    if (layout.manual || !(layout.layer.y > 0)) return where
    return {
      ...where,
      layout: {
        ...layout,
        layer: { ...layout.layer, y: Math.max(layout.layer.y, this.lastRow + 1) },
      },
    }
  }
  arrange(items, span) {
    const { manager, slots } = this
    if (manager.fixed) this.lastRow = items.reduce((end, b) => Math.max(end, b.y), 0)
    const input = manager.fixed ? items : pairBoxes(items, slots, span)
    const result = manager.arrange(input, span)
    if (!manager.fixed) narrowStack(input, result, span)
    this.boxes = input.map((item) => ({ ...item, ...result.positions.get(item.id) }))
    return result
  }
}
