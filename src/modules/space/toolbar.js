import { btn, el } from '../../surfaces/dom.js'
import { creatorButtons } from '../../surfaces/creators.js'
import { paperHeading } from './heading.js'
import { paperCommands } from './commands.js'
import { labels } from './layout/LayoutManager.js'
import { layoutPanel } from './layout-panel.js'

import { hasWriting } from '../../data/writing.js'
export function paperToolbar(c, id, view, layout, writer, navigation) {
  const { bar, frame, rect, tail } = view
  const actions = paperCommands(c, id, view.expandedHeight)
  const heading = paperHeading(bar, id, actions, navigation)
  const primary = el('div', bar, 'write-tools')
  primary.setAttribute('role', 'group')
  primary.setAttribute('aria-label', '留白工具')
  writer.tools(primary)
  const more = btn(
    primary,
    '更多',
    () => {
      const open = frame.classList.toggle('paper-more-open')
      more.setAttribute('aria-expanded', String(open))
      c.relayout()
    },
    '独立卡片、手写和留白设置',
    'write-more',
  )
  more.setAttribute('aria-expanded', 'false')
  const controls = el('div', bar, 'paper-controls')
  const pen = paperCreators(c, controls, id, rect)
  el('span', controls, 'paper-fill')
  const choose = btn(
    controls,
    '布局',
    () => layoutPanel(c, id, layout, rect),
    '选择这块留白的布局',
    'paper-layout',
  )
  choose.setAttribute('aria-label', '留白布局')
  btn(controls, '缩短', () => actions.resize(-160))
  btn(controls, '加高', () => actions.resize(160))
  btn(controls, '移除留白', actions.remove, '移至回收站，独立卡片回到页边', 'paper-remove')
  el('div', frame, 'paper-hint', '双击写字  ·  Ctrl+V 粘贴  ·  可拖入笔记')
  const start = btn(
    tail,
    '继续写',
    () => c.use('regions')?.write(id, true),
    '在已有卡片下方直接写字',
    'start-writing',
  )
  el('div', tail, 'paper-fill')
  const trim = btn(
    tail,
    '收紧空白',
    async () => {
      if (c.busy() || !(await c.finishEdit())) return
      const base = c.get(id)
      if (base && !base.deletedAt && base.payload.height > 150)
        await c.update(base, { payload: { ...base.payload, height: 150 } })
      requestAnimationFrame(() => tail.scrollIntoView({ block: 'nearest', behavior: 'instant' }))
    },
    '取消手动加高，按内容自动调整',
    'trim-paper',
  )
  btn(tail, '收起留白', navigation.fold, '保存并收起整块留白', 'fold-here')
  return (record, count) => {
    const writing = !!record.payload.writing
    heading(record, count, hasWriting(record.payload))
    frame.classList.toggle('paper-folded', !!record.layout.collapsed)
    frame.classList.toggle('paper-write', writing)
    primary.hidden = !writing
    start.hidden = writing || !c.use('writing')
    trim.hidden = record.payload.height <= 150
    choose.textContent = labels[layout.mode] + ' ▾'
    if (pen) pen.disabled = layout.manager.fixed
  }
}

// One binding for the original toolbar and the scrolled reading position.
export function paperCreators(c, controls, id, rect, start) {
  creatorButtons(
    c,
    controls,
    () => {
      if (c.busy()) throw Error('请先结束当前操作')
      const b = rect()
      if (!b) throw Error('请先展开留白')
      return { region: id, free: true, auto: true, autoStart: start?.(b), x: b.left, y: b.top }
    },
    { limit: 3, title: '在留白内添加', prefix: start ? '' : '＋' },
  )
  return (
    c.use('centralPen') &&
    btn(
      controls,
      '手写',
      async () => {
        if (await c.finishEdit()) await c.use('centralPen')(id)
      },
      '在这块留白内手写',
      'paper-pen',
    )
  )
}
