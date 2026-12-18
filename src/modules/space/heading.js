import { btn, el } from '../../surfaces/dom.js'
import { icon } from '../../surfaces/card-actions.js'
import { disclosure } from '../../surfaces/disclosure.js'
import { titleOf } from './content.js'

export function paperHeading(bar, id, actions, navigation) {
  const { open, fold, keep } = navigation
  const head = el('div', bar, 'paper-heading')
  let named = false,
    collapsed = false
  const title = btn(
    head,
    '留白',
    () => (collapsed ? open() : named ? fold() : actions.rename()),
    '设置留白标题',
    'paper-title',
  )
  const rename = btn(head, '', actions.rename, '修改留白标题', 'paper-rename')
  rename.setAttribute('aria-label', '修改留白标题')
  icon(rename, 'm15 5 4 4M4 20l4-1L21 6l-3-3L5 16z')
  const count = el('span', head, 'paper-count')
  const pin = btn(head, '保持展开', keep, '点回讲义时仍然保持展开', 'paper-pin')
  navigation.attach(pin)
  const toggle = disclosure(
    head,
    id,
    (_, closing) => (closing ? fold() : open()),
    '整块留白',
    'paper-toggle',
  )
  bar.addEventListener('click', (event) => {
    if (collapsed && !event.target.closest('button,input,select,a')) open()
  })
  return (record, size, hasBody = false) => {
    const text = titleOf(record.payload)
    named = !!text
    collapsed = !!record.layout.collapsed
    head.classList.toggle('named', named)
    title.textContent = text || '留白'
    title.title = collapsed ? '展开查看内容' : named ? '收起内容' : '设置留白标题'
    if (named || collapsed) title.setAttribute('aria-expanded', String(!collapsed))
    else title.removeAttribute('aria-expanded')
    toggle(collapsed)
    count.textContent =
      [hasBody ? '正文' : '', size ? size + ' 项' : ''].filter(Boolean).join(' · ') || '空白'
  }
}
