import { btn, el } from '../../surfaces/dom.js'
import { pairLayout } from './layout/PairLayout.js'

export function pairControls(c, id, p, parent, rect) {
  if (p.manager.fixed) return
  const choices = p.boxes
    .map((b) => c.get(b.id))
    .filter((n) => n && !n.deletedAt && !n.layout.layer?.span)
  if (choices.length >= 2) {
    btn(
      parent,
      '自由双列',
      () => {
        const panel = c.panel('自由双列')
        el('small', panel, '', '先选左边，再选右边。两张卡片等宽，保留各自高度。可继续拖动或缩放。')
        const selected = []
        const rows = []
        const list = el('div', panel, 'pair-list')
        for (const n of choices) {
          const title = c.labelFor(n.kind) + ' · ' + c.describe(n).replace(/\s+/g, ' ').slice(0, 68)
          const line = btn(
            list,
            title,
            () => {
              const i = selected.indexOf(n.id)
              if (i >= 0) selected.splice(i, 1)
              else if (selected.length < 2) selected.push(n.id)
              refresh()
            },
            title,
            'pair-option',
          )
          rows.push({ line, title, id: n.id })
        }
        function refresh() {
          for (const { line, title, id } of rows) {
            const i = selected.indexOf(id)
            line.setAttribute('aria-pressed', String(i >= 0))
            line.textContent = (i < 0 ? '' : i === 0 ? '左 · ' : '右 · ') + title
            line.disabled = i < 0 && selected.length === 2
          }
          apply.disabled = selected.length !== 2
        }
        const row = el('div', panel, 'row')
        const apply = btn(
          row,
          '等宽并排',
          async () => {
            const base = c.get(id)
            const area = rect()
            const picked = selected.map((id) => c.get(id))
            if (
              !area ||
              p.manager.fixed ||
              !base ||
              base.deletedAt ||
              picked.some((n) => !n || n.deletedAt || n.layout.layer?.id !== base.id)
            )
              return c.say('布局已经变化，请重新选择')
            const layout = pairLayout(base.layout, picked, p.boxes, p.manager.project, area.width)
            await c.update(base, { layout })
            c.close()
            const node = c.surface(picked[0].id)
            node?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
            c.say('已并排，可单独拖动或调宽 · ↶ 撤销')
          },
          '只调整选中的两张卡片',
          'primary',
        )
        btn(row, '交换左右', () => {
          selected.reverse()
          refresh()
        })
        refresh()
      },
      '只并排两张，不锁住整块留白',
      'pair-start',
    )
  }
  if (p.slots.size) {
    btn(parent, '解除全部配对', async () => {
      const base = c.get(id)
      await c.update(base, { layout: { ...base.layout, pairs: [] } })
      c.close()
    })
  }
}
