import { keepDockClear } from '../surfaces/dock.js'
import { btn, el, clamp, typing } from '../surfaces/dom.js'
import { catalogue, matching } from './actions.js'
import style from './workbench.css'

// One shell per page. Only current commands survive a preference change.
export function workbench({
  ui,
  dock,
  pane,
  commands,
  cards,
  layout,
  editor,
  site,
  hidden,
  busy,
  show,
  close,
  panel,
  choose,
  appearance,
  options,
  toggle,
  travel,
  missing,
  repair,
  canUndo,
  canRedo,
  selectionTarget,
  clearSelection,
}) {
  el('style', ui, '', style)
  const quick = el('div', ui, 'add-pop')
  const handle = btn(ui, '＋', () => openAdd(block), '在这一段添加笔记或留白', 'add-handle')
  quick.hidden = handle.hidden = true
  let block, target, menu, moreBtn, undoBtn, focused, shown
  const current = () => site()?.blocks || []
  const allowed = () => site() && !busy() && !hidden()
  const usable = (b) => b && b.isConnected && current().includes(b)
  function clear() {
    quick.hidden = true
    quick.replaceChildren()
    handle.hidden = true
    target = null
    block = null
    if (focused) {
      focused.removeAttribute('data-margin-target')
      focused = null
    }
  }
  function at(b) {
    if (!usable(b)) throw Error('段落已变化，请重新定位')
    const r = b.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: layout.btop(b) + 1, free: false, block: b }
  }
  function middle() {
    return current()[layout.nearest(innerHeight * 0.46)]
  }
  function underPointer() {
    const b = usable(block) ? block : middle()
    return b && at(b)
  }
  async function invoke(item, point) {
    if (busy() || !site() || !(await editor.finish())) return
    if (item.group === 'insert' && point?.block) point = at(point.block)
    if (!(await close())) return
    clearSelection()
    if (item.group === 'insert' || item.group === 'primary' || item.pinned) show()
    await item.run(point)
  }
  async function openAdd(b) {
    if (!allowed() || !menu.insert.length) return
    if (!quick.hidden) {
      clear()
      return
    }
    const selected = b ? null : selectionTarget()
    const local = usable(b)
    b = local ? b : middle()
    if (!b) return
    if (!(await close()) || !usable(b)) return
    clearSelection()
    const pos = at(b)
    target = selected || pos
    focused = b
    b.setAttribute('data-margin-target', '')
    const r = b.getBoundingClientRect()
    quick.replaceChildren()
    const title = el('div', quick, 'add-target')
    el('b', title, '', selected ? '关联选区' : local ? '在此添加' : '当前段落')
    el(
      'span',
      title,
      '',
      (selected?.excerpt || b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80) ||
        '图片或内容块',
    )
    btn(
      title,
      selected ? '改为段落' : '换段落',
      () => choose((p) => openAdd(current()[layout.nearest(p.y)]), '点一下要添加笔记的段落 '),
      '点选其他段落',
      'retarget',
    )
    const grid = el('div', quick, 'add-grid')
    for (const action of menu.insert.slice(0, 6)) {
      btn(
        grid,
        action.label,
        () => invoke(action, selected && action.acceptsTarget ? selected : pos),
        action.label,
        'add-item',
      )
    }
    if (menu.insert.length > 6) btn(grid, '全部…', () => more(pos), '全部操作')
    el('small', quick, '', '也可以直接粘贴截图或代码')
    quick.hidden = false
    const d = dock.getBoundingClientRect()
    quick.style.left =
      clamp(local ? r.left : d.right - quick.offsetWidth, 8, innerWidth - quick.offsetWidth - 8) +
      'px'
    quick.style.top =
      clamp(
        local ? Math.max(12, r.top) : d.top - quick.offsetHeight - 9,
        8,
        innerHeight - quick.offsetHeight - 8,
      ) + 'px'
  }
  function more(pos = underPointer()) {
    if (!allowed()) return
    clearSelection()
    clear()
    const p = panel('全部操作')
    const filter = el('input', p)
    filter.type = 'search'
    filter.placeholder = '搜索功能，如 备份、留白、图片'
    const list = el('div', p, 'command-list')
    const cfg = [
      {
        id: 'display',
        label: '显示设置',
        keywords:
          '字号 样式 颜色 画笔 手绘 高亮 虚线 下划线 波浪线 词卡 单词 释义 原文 关联 大小 隐藏提示 自动保存 自动收起 展开 摘要 双击 书写 标题 跨页 匹配',
        run: appearance,
      },
      {
        id: 'prefs',
        label: '模块与备份',
        keywords: '设置 备份 导出 导入 回收站 数据 开关 存储 自动备份 目录 恢复 ZIP',
        run: options,
      },
      { id: 'hide', label: '隐藏', keywords: '阅读 收起 原文 全部 Alt+Shift+H', run: toggle },
      { id: 'go-back', label: '撤销', run: () => travel(true), disabled: !canUndo() },
      { id: 'go-forward', label: '重做', run: () => travel(false), disabled: !canRedo() },
      ...(missing().length
        ? [{ id: 'locate', label: '待定位 ' + missing().length, run: repair }]
        : []),
    ]
    function draw() {
      list.replaceChildren()
      const sections = [
        ['管理', cfg],
        ['工具', menu.rest],
        ['添加至所选段落', menu.insert],
        ['常用', menu.primary],
      ]
      for (const [label, actions] of sections) {
        const matches = matching(actions, filter.value)
        if (!matches.length) continue
        el('small', list, 'group-name', label)
        const grid = el('div', list, 'command-grid')
        for (const a of matches) {
          const button = btn(grid, a.label, () => invoke(a, pos), a.keywords || a.label)
          if (a.id === 'prefs') button.title = '模块开关、备份、导入与回收站'
          button.disabled = !!a.disabled
        }
      }
      if (!list.childElementCount) el('small', list, '', '没有匹配的操作')
    }
    filter.oninput = draw
    filter.onkeydown = (e) => {
      if (e.isComposing || e.keyCode === 229) return
      if (e.key === 'Enter') {
        e.preventDefault()
        list.querySelector('button:not(:disabled)')?.click()
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        list.querySelector('button:not(:disabled)')?.focus()
      }
    }
    draw()
    if (matchMedia('(hover:hover)').matches) filter.focus({ preventScroll: true })
  }
  function paint() {
    clear()
    dock.replaceChildren()
    menu = catalogue(commands, cards)
    shown = !hidden()
    if (hidden()) {
      btn(dock, '显示', toggle, '恢复笔记', 'primary')
      return
    }
    if (menu.insert.length)
      btn(
        dock,
        '＋ 添加',
        () => openAdd(null),
        '在当前段落添加，或用段落边的＋',
        'primary add-dock',
      )
    for (const item of menu.primary) btn(dock, item.label, () => invoke(item), item.label)
    el('span', dock, 'sep')
    undoBtn = btn(dock, '↶', () => travel(true), '撤销 Ctrl+Z', 'undo')
    moreBtn = btn(dock, '更多', () => more(), '全部操作 · Alt+/', 'more')
    update()
  }
  function update() {
    avoidControls()
    if (shown === hidden()) return paint()
    if (hidden()) return
    undoBtn.disabled = !canUndo()
    moreBtn.classList.toggle('needs-review', !!missing().length)
    moreBtn.title = missing().length ? '待定位 ' + missing().length : '全部操作 · Alt+/'
  }
  const avoidControls = keepDockClear(ui, dock)

  let raf, hover
  function track(e) {
    if (e.target === ui.host || e.buttons || e.pointerType === 'touch') return
    hover = { x: e.clientX, y: e.clientY }
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0
        if (
          !allowed() ||
          !menu?.insert.length ||
          !quick.hidden ||
          !pane.hidden ||
          editor.current() ||
          !window.getSelection()?.isCollapsed
        ) {
          handle.hidden = true
          return
        }
        const { l, right } = layout.bounds()
        const { x, y } = hover
        if (x < l - 40 || x > right + 8) {
          handle.hidden = true
          block = null
          return
        }
        const b = current()[layout.nearest(y)]
        if (!b) return
        const r = b.getBoundingClientRect()
        if (y < r.top - 9 || y > r.bottom + 9 || l < 36) {
          handle.hidden = true
          block = null
          return
        }
        block = b
        handle.hidden = false
        handle.style.left = Math.round(l - 33) + 'px'
        handle.style.top = clamp(r.height > 170 ? y - 14 : r.top + 2, 6, innerHeight - 40) + 'px'
      })
  }
  document.addEventListener(
    'pointerup',
    (e) => {
      if (
        e.pointerType !== 'touch' ||
        e.target === ui.host ||
        e.target.closest('a,input,button,textarea,select,[contenteditable]')
      )
        return
      if (current().some((b) => b.contains(e.target)))
        track({ clientX: e.clientX, clientY: e.clientY, target: e.target })
    },
    true,
  )
  document.addEventListener('pointermove', track, { passive: true, capture: true })
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target !== ui.host) clear()
    },
    true,
  )
  ui.addEventListener(
    'pointerdown',
    (e) => {
      if (!quick.contains(e.target) && !handle.contains(e.target)) clear()
    },
    true,
  )
  window.addEventListener('scroll', clear, { passive: true })
  window.addEventListener('resize', clear)
  document.addEventListener('selectionchange', () => {
    if (!window.getSelection()?.isCollapsed) handle.hidden = true
  })
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229 || e.defaultPrevented || e.repeat || !site() || busy())
      return
    if (
      e.altKey &&
      e.shiftKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      e.code === 'KeyH' &&
      !typing(e.target) &&
      !typing(ui.activeElement)
    ) {
      e.preventDefault()
      toggle()
      return
    }
    if (hidden()) return
    if (e.key === 'Escape') return clear()
    if (typing(e.target) || typing(ui.activeElement)) return
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'Slash') {
      e.preventDefault()
      e.stopPropagation()
      more()
    }
  })
  return {
    paint,
    preferencesChanged(owners) {
      if (commands.some((command) => command.pinned && owners.has(command.owner))) paint()
    },
    clear,
    update,
    avoidControls,
    pastePoint: () =>
      target?.resolve
        ? target
        : target && usable(target.block)
          ? { ...at(target.block), free: true, auto: true }
          : null,
  }
}
