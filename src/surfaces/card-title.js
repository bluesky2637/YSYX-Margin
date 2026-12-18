import { btn, el } from './dom.js'
import { icon } from './card-actions.js'
export const bookmarkPath = 'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z'

// Folded cards use the same title and marker as their reading view.
export function cardTitle(parent, title, action, folded = false, meta = '') {
  const node = btn(
    parent,
    '',
    action,
    (folded ? '展开 · ' : '编辑标题 · ') + title,
    folded ? 'pill card-title' : 'card-title',
  )
  icon(node, bookmarkPath)
  const label = el('span', node, '', title)
  if (meta) el('small', label, 'title-status', meta)
  node.setAttribute(
    'aria-label',
    (folded ? '展开 · ' : '编辑标题 · ') + title + (meta ? ' · ' + meta : ''),
  )
  if (folded) node.setAttribute('aria-expanded', 'false')
  return node
}
