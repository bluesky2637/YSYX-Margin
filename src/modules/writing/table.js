import { select } from '../../surfaces/dom.js'

// Keep cell navigation, table selection, history and mutations in TableKit.
export function tableMenu(parent, getEditor) {
  const items = [
    ['', '表格'],
    ['insertTable', '插入 3 × 3 表格'],
    ['addRowBefore', '上方插入行'],
    ['addRowAfter', '下方插入行'],
    ['addColumnBefore', '左侧插入列'],
    ['addColumnAfter', '右侧插入列'],
    ['toggleHeaderRow', '切换表头'],
    ['mergeOrSplit', '合并 / 拆分单元格'],
    ['deleteRow', '删除当前行'],
    ['deleteColumn', '删除当前列'],
    ['deleteTable', '删除表格'],
  ]
  const menu = select(parent, items, '', (name) => {
    menu.value = ''
    const ed = getEditor()
    if (!name || !ed || ed.isDestroyed || ed.view.composing) return
    if (name === 'insertTable')
      ed.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
    else ed.chain().focus()[name]().run()
  })
  menu.className = 'write-table'
  menu.title = '插入表格或编辑当前表格'
  menu.setAttribute('aria-label', '表格操作')
  return menu
}
const previous = new WeakMap()
export function syncTableMenu(menu, inside) {
  if (previous.get(menu) === inside) return
  previous.set(menu, inside)
  for (const option of menu.options) {
    if (option.value) option.hidden = option.disabled = (option.value === 'insertTable') === inside
  }
}
