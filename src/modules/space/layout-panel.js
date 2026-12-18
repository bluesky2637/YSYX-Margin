import { pairControls } from './pairs.js'
import { chooseLayout, labels } from './layout/LayoutManager.js'
import { btn, el } from '../../surfaces/dom.js'
export async function layoutPanel(c, id, layout, rect) {
  if (c.busy() || !(await c.finishEdit())) return
  const panel = c.panel('留白布局')
  el('small', panel, '', '仅调整这块留白的显示方式，保留你的手动位置。')
  const row = el('div', panel, 'row paper-modes')
  const options = Object.entries(labels)
  if (c.get(id)?.layout.grid) options.unshift(['restore', '恢复原布局'])
  options.push(['default', '跟随默认'])
  for (const [mode, label] of options) {
    const button = btn(row, label, async () => {
      const base = c.get(id)
      if (!base || base.deletedAt) return
      await c.update(base, { layout: chooseLayout(base.layout, mode) })
      c.close()
    })
    button.setAttribute('aria-pressed', String(mode === layout.mode))
  }
  const extras = el('div', panel, 'row')
  pairControls(c, id, layout, extras, rect)
  btn(extras, '新建与展开设置', () => c.openDisplay())
  el(
    'small',
    panel,
    'item',
    '自由双列只调整选中的两张。单列铺满会把整块留白排成一列，手写保留原比例，恢复原布局后可继续拖动。',
  )
}
