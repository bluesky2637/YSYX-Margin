import { btn, el, svg } from '../../surfaces/dom.js'

export const linkDisplay = {
  label: '关联提示',
  order: 2,
  common: ['dock', 'hover', 'mode'],
  help: '词卡只显示数量。图片和手绘的提示放在操作栏。隐藏提示后，仍可从卡片设置里管理关联。',
  fields: {
    dock: {
      label: '底栏添加时',
      initial: 'selection',
      choices: { selection: '关联已选原文', block: '仅定位段落' },
    },
    hover: { label: '悬停时双向提示', initial: 'yes', choices: { yes: '开启', no: '关闭' } },
    code: { label: '代码栏关联入口', initial: 'yes', choices: { yes: '显示', no: '收进工具栏' } },
    shortcut: { label: '选区代码按钮', initial: 'yes', choices: { yes: '显示', no: '隐藏' } },
    mode: {
      label: '显示方式',
      initial: 'summary',
      choices: { summary: '小字摘要', count: '仅数字', tools: '仅操作时', off: '隐藏提示' },
    },
    size: {
      label: '提示字号',
      initial: '10',
      choices: { 10: '10 px', 11: '11 px', 12: '12 px', 13: '13 px' },
    },
    length: {
      label: '摘要长度',
      initial: '8',
      choices: { 4: '4 字', 8: '8 字', 12: '12 字', 20: '20 字' },
    },
  },
  preview(root, prefs) {
    if (['summary', 'count'].includes(prefs.mode))
      hint(root, prefs, '程序执行的指令都会被记录', 1, false, () => {})
    else if (prefs.mode === 'tools') el('small', root, '', '操作卡片时显示关联数量')
    el('div', root, 'rel-sample', '每条指令都会写入日志吗？')
  },
}

export function hint(parent, prefs, detail, count, inline, action) {
  const chars = Array.from(detail.trim().replace(/\s+/g, ' '))
  const excerpt = chars.slice(0, +prefs.length).join('') + (chars.length > +prefs.length ? '…' : '')
  const text = inline || prefs.mode === 'count' ? String(count) : excerpt + ' · ' + count
  const mark = btn(parent, text, action, detail + ' · 查看关联，Shift + 点击跳转', 'rel-mini')
  arrow(mark)
  mark.dataset.count = String(count)
  mark.style.fontSize = prefs.size + 'px'
  mark.setAttribute('aria-label', '查看 ' + count + ' 条关联，' + excerpt)
  if (!inline) parent.prepend(mark)
  return mark
}

export function arrow(button) {
  const icon = svg(button)
  icon.setAttribute('aria-hidden', 'true')
  icon.setAttribute('viewBox', '0 0 12 12')
  icon.setAttribute('width', '1em')
  icon.setAttribute('height', '1em')
  const path = svg(icon, 'path')
  path.setAttribute('d', 'M2 10L10 2M3 2H10V9')
  path.setAttribute('stroke', 'currentColor')
  path.setAttribute('fill', 'none')
  path.setAttribute('stroke-width', '1.35')
  button.prepend(icon)
}
