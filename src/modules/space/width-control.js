import { el } from '../../surfaces/dom.js'
import { choices, withWidth } from './layout/CardWidth.js'

export function widthControl(c, parent, n, paper) {
  const layer = n.layout.layer
  if (!paper || layer.span || layer.side != null || paper.slots.has(n.id) || paper.manager.fixed)
    return
  const row = el('label', parent, 'row', '留白宽度')
  const select = el('select', row)
  select.setAttribute('aria-label', '留白宽度')
  for (const [value, label] of Object.entries(choices))
    el('option', select, '', label).value = value
  select.value = layer.widthMode || 'original'
  select.onchange = async () => {
    const base = c.get(n.id)
    if (!base || base.deletedAt || base.layout.layer?.id !== layer.id) return
    await c.update(base, { layout: withWidth(base.layout, select.value) })
    c.close()
  }
}
