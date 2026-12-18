import { check } from '../data/model.js'
export function targets({ documentState, layout, get, blockIndex, regions }) {
  return {
    place(p, width) {
      const { site, page, anchors } = documentState()
      check(site && page === location.pathname, '请在当前章节重新选择')
      if (p?.block) {
        const i = site.blocks.indexOf(p.block)
        check(i >= 0, '段落已更新，请重新选择')
        const where = layout.placeAt({ x: 0, y: layout.btop(p.block) + 1, free: false }, width)
        return { ...where, anchor: anchors[i] }
      }
      if (!p?.relatedTo) return layout.placeAt(p, width)
      const parent = get(p.relatedTo)
      check(
        parent && !parent.deletedAt && parent.page === page && page === location.pathname,
        '原关联已失效，请重新选择',
      )
      const surface = regions()
      const region = surface?.rect(parent.id) ? parent.id : parent.layout.layer?.id
      if (region && surface?.rect(region)) {
        const placed = layout.placeAt({ region, auto: true }, width)
        return { ...placed, extensions: { relatedIds: [parent.id] } }
      }
      if (parent.anchor?.type === 'page') {
        const placed = layout.placeAt(
          { independent: true, workspaceSide: parent.layout.side },
          width,
        )
        return {
          ...placed,
          layout: { ...placed.layout, side: parent.layout.side, dy: parent.layout.dy },
          extensions: { relatedIds: [parent.id] },
        }
      }
      const i = blockIndex(parent)
      check(i >= 0, '请先重新定位原文')
      const place = layout.placeAt({ x: 0, y: layout.btop(site.blocks[i]), free: false }, width)
      return { ...place, anchor: anchors[i], extensions: { relatedIds: [parent.id] } }
    },
    pointFor(n) {
      const { site, page } = documentState()
      check(
        site && n && !n.deletedAt && n.page === page && page === location.pathname,
        '原关联已失效，请重新选择',
      )
      if (n.anchor?.type === 'page') return { x: 0, y: 0, free: false, relatedTo: n.id }
      const i = blockIndex(n)
      check(i >= 0, '请先重新定位原文')
      return { x: 0, y: layout.btop(site.blocks[i]), free: false, relatedTo: n.id }
    },
  }
}
