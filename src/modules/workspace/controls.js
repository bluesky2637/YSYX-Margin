import { el, btn } from '../../surfaces/dom.js'
import { creatorButtons } from '../../surfaces/creators.js'
import { available, modes, sides } from './ViewportAdapter.js'
import { resizeController } from './ResizeController.js'
const names = { left: '左', right: '右' }

export function controls(c, actions, widths) {
  const container = el('div', c.ui, 'ws-ui')
  const bar = el('div', container, 'ws-bar')
  const left = el('div', bar, 'ws-group')
  const center = el('div', bar, 'ws-group ws-center')
  const right = el('div', bar, 'ws-group')
  const settings = btn(
    center,
    '',
    () => {
      if (!c.busy()) c.openDisplay()
    },
    '工作区设置',
    'ws-settings',
  )
  const read = btn(center, '正文', () => actions.pan(), '移到正文', 'ws-reader')
  const focus = btn(center, '专注阅读', actions.focus, '暂时隐藏两侧笔记', 'ws-focus')
  const lanes = {}
  let plan
  container.hidden = true
  function create(side) {
    if (c.busy()) return
    actions.pan(side)
    const panel = c.panel('添加至' + names[side] + '侧留白')
    const row = el('div', panel, 'row ws-create')
    creatorButtons(c, row, () => {
      c.close()
      return { x: 0, y: innerHeight * 0.42, workspaceSide: side }
    })
    if (c.use('marginPen'))
      btn(row, '手写', async () => {
        c.close()
        if (await c.finishEdit()) await c.use('marginPen')()
      })
    el('small', panel, '', '新卡靠近当前阅读段落。也可在空白处双击写字，或直接粘贴截图和代码。')
  }
  for (const side of sides) {
    const group = side === 'left' ? left : right
    const label = names[side]
    const toggle = btn(group, label + '栏', () => actions.toggle(side), '', 'ws-toggle')
    const add = btn(group, '＋', () => create(side), '在' + label + '侧添加', 'ws-add')
    add.setAttribute('aria-label', add.title)
    const look = btn(group, '查看', () => actions.pan(side), '移到' + label + '侧', 'ws-look')
    const lane = el('div', container, 'ws-lane')
    lane.dataset.side = group.dataset.side = side
    const handle = el('div', lane, 'ws-handle')
    handle.title = '拖动调整' + label + '栏宽度，双击还原'
    handle.setAttribute('aria-label', label + '栏宽度')
    resizeController(handle, side, {
      read: () => plan[side],
      preview: (n) => widths.preview(side, n),
      commit: (n) => widths.change(side, n),
      restore: () => widths.restore(side),
      allowed: () => !!plan?.[side] && !c.busy(),
    })
    lanes[side] = { lane, handle, group, add, look, toggle }
  }
  return {
    headerBottom: () => bar.getBoundingClientRect().bottom,
    hide() {
      container.hidden = true
      plan = null
    },
    dispose() {
      container.remove()
    },
    draw(next, mode, top, bottom) {
      container.hidden = false
      plan = next
      bar.style.top = top + 'px'
      settings.textContent = modes[mode] + ' ▾'
      read.hidden = !plan.pan
      focus.textContent = mode === 'focus' ? '恢复布局' : '专注阅读'
      focus.title = mode === 'focus' ? '退出专注阅读' : '暂时隐藏两侧笔记'
      for (const side of sides) {
        const { lane, handle, group, add, look, toggle } = lanes[side]
        const size = plan[side],
          label = names[side]
        group.hidden = !available(mode, side)
        toggle.textContent = (size ? '收起' : '展开') + label + '栏'
        toggle.title = toggle.textContent
        toggle.setAttribute('aria-expanded', String(!!size))
        lane.hidden = add.hidden = !size
        look.hidden = !size || !plan.pan
        if (!size) continue
        lane.style.setProperty('--ws-top', top + 42 + 'px')
        Object.assign(lane.style, {
          left: (side === 'left' ? plan.start - size : plan.end) + 'px',
          width: size + 'px',
          top: top + 42 + 'px',
          height: Math.max(innerHeight, bottom) - (top + 42) + 'px',
        })
        handle.setAttribute('aria-valuenow', String(size))
        handle.setAttribute('aria-valuetext', size + ' 像素')
      }
    },
  }
}
