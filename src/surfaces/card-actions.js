import { btn, svg } from './dom.js'

export function icon(parent, path) {
  const image = svg(parent)
  image.setAttribute('viewBox', '0 0 24 24')
  image.setAttribute('aria-hidden', 'true')
  svg(image, 'path').setAttribute('d', path)
  return image
}

// The surface owns the actual card commands. Toolbars only toggle visibility.
export function cardActions(bar, input, cls = '') {
  const more = btn(
    bar,
    '',
    () => {
      const open = more.getAttribute('aria-expanded') !== 'true'
      more.setAttribute('aria-expanded', String(open))
      if (!open) input?.focus({ preventScroll: true })
    },
    '卡片操作',
    'card-more ' + cls,
  )
  more.setAttribute('aria-label', '卡片操作')
  more.setAttribute('aria-expanded', 'false')
  icon(more, 'M5 12h.01M12 12h.01M19 12h.01')
  const hide = () => more.setAttribute('aria-expanded', 'false')
  input?.addEventListener('focus', hide)
  input?.addEventListener('pointerdown', hide)
  bar.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && more.getAttribute('aria-expanded') === 'true') {
      e.preventDefault()
      e.stopPropagation()
      hide()
      input?.focus({ preventScroll: true })
    }
  })
  return more
}
