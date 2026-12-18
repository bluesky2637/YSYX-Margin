import { siteAdapter } from '../../sites/ysyx/workspace.js'
import { controls } from './controls.js'
import { collapseController } from './CollapseController.js'
import { viewport, available } from './ViewportAdapter.js'
import { regionBounds, sideAt, viewOffset } from './RegionManager.js'
import { widthPreferences } from './widths.js'

export function workspaceManager(c) {
  const adapter = siteAdapter()
  const collapse = collapseController()
  let plan = null,
    temporary = false,
    mode = 'original',
    lastChoice = 'original',
    needPan
  const widths = widthPreferences(chrome.storage, (error) => {
    if (error) c.say(error)
    c.relayout()
  })
  const width = () => document.documentElement.clientWidth
  function pan(side) {
    if (plan) window.scrollTo({ left: viewOffset(plan, width(), side), behavior: 'instant' })
  }
  function hide() {
    if (plan) {
      adapter.reset()
      ui.hide()
      plan = null
    }
  }
  async function focus() {
    if (c.busy() || !(await c.finishEdit())) return
    c.close()
    if (c.display().mode === 'focus') await c.setDisplay({ mode: collapse.previous })
    else temporary = !temporary
    c.relayout()
  }
  async function toggle(side) {
    if (c.busy() || !(await c.finishEdit()) || !plan) return
    const shown = !!plan[side]
    collapse.toggle(side, shown)
    needPan = shown ? 'reader' : side
    c.relayout()
  }
  const ui = controls(c, { pan, focus, toggle }, widths)
  c.scope.add(() => {
    hide()
    widths.dispose()
    ui.dispose()
    c.relayout()
  })
  function layout(root, hidden) {
    if (hidden || !root) {
      hide()
      return
    }
    const prefs = c.display()
    if (lastChoice !== prefs.mode) {
      temporary = false
      lastChoice = prefs.mode
    }
    mode = temporary ? 'focus' : prefs.mode
    collapse.setMode(mode)
    const next = viewport({
      ...collapse.state(),
      compact: prefs.compact,
      width: width(),
      height: innerHeight,
      widths: widths.read(),
    })
    if (!next) {
      hide()
      needPan = null
      return
    }
    const center =
      next.pan && (!plan?.pan || plan.single !== next.single || plan.width !== next.width)
    // Keep the paragraph being read in place while the text reflows.
    const ref =
      window.scrollY > 60 && plan?.content !== next.content
        ? c.blocks().find((el) => el.getBoundingClientRect().bottom > 125)
        : null
    const before = ref?.getBoundingClientRect().top
    plan = next
    const top = adapter.apply(root, plan)
    if (ref) {
      const dy = ref.getBoundingClientRect().top - before
      if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: 'instant' })
    }
    ui.draw(plan, mode, top, root.getBoundingClientRect().bottom + window.scrollY)
    if (needPan || center) {
      pan(needPan)
      needPan = null
    }
  }
  async function reveal(side) {
    if (!plan) return
    if (!plan[side]) {
      temporary = false
      collapse.reveal(side)
      const choice = c.display().mode
      if (!available(choice, side)) await c.setDisplay({ mode: choice === 'focus' ? side : 'both' })
      collapse.reveal(side)
    }
    needPan = side
    c.relayout()
  }
  c.command({
    id: 'open',
    label: '左右留白',
    keywords: '侧栏 工作区 布局 横向平移',
    order: 12,
    run: () => c.openDisplay(),
  })
  c.command({
    id: 'focus',
    label: '切换专注阅读',
    keywords: '隐藏两侧 恢复布局',
    order: 13,
    run: focus,
  })
  c.command({ id: 'reset', label: '重置左右栏宽度', order: 98, run: widths.reset })
  return {
    layout,
    hide,
    reveal,
    headerBottom: () => (plan ? ui.headerBottom() : undefined),
    bounds: () => (plan ? regionBounds(plan, window.scrollX) : null),
    sideAt,
    target(side) {
      if (!plan) return side
      if (!plan.opened.length) throw Error('请先展开一侧留白，再添加页边笔记')
      if (side && !plan[side]) throw Error('目标侧栏已收起')
      return side || (plan.right ? 'right' : 'left')
    },
  }
}
