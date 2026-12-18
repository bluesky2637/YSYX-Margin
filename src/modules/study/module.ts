import type { Module } from '../../contracts'
import { btn, el } from '../../surfaces/dom.js'
const labels = ['未分类', '尚未理解', '等待实验', '已经理解', '后续补充']
const colors = ['#9bada6', '#cb513f', '#d39a21', '#138460', '#4785d0']
export default {
  id: 'study',
  label: '学习状态',
  description: '给旁注、代码和划线标上学习进度',
  activate(c) {
    c.provide('filters', labels)
    const status = (n) => (labels[n.extensions.study] ? Number(n.extensions.study) : 0)
    c.provide('filterValue', status)
    c.provide('badge', (n) => {
      const i = status(n)
      return i ? { name: labels[i], color: colors[i] } : null
    })
    c.provide('badgeSettings', (p, n) => {
      const row = el('div', p, 'row')
      labels.forEach((s, i) => {
        const b = btn(
          row,
          s,
          async () => {
            await c.update(n, { extensions: { ...n.extensions, study: i } })
            c.close()
          },
          s,
          i === status(n) ? 'on' : '',
        )
        b.style.borderBottom = '3px solid ' + colors[i]
      })
    })
  },
} satisfies Module
