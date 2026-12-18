import { forgetBlock } from '../../anchors/blocks.js'
export function article() {
  const root =
    document.querySelector('main .theme-default-content,main .vp-doc') ||
    document.querySelector('article') ||
    document.querySelector('main')
  if (!root) return null
  const group = root.querySelector(':scope > div > h1')?.parentElement || root
  const blocks = [...group.children].filter(
    (b) => !b.matches('ysyx-space,style,script') && b.getBoundingClientRect().height > 0,
  )
  return blocks.length ? { root, blocks, group } : null
}
export function watch(scan, site) {
  let path = location.pathname
  let delay
  const schedule = () => {
    clearTimeout(delay)
    delay = setTimeout(scan, 100)
  }
  const observer = new MutationObserver((records) => {
    const current = site()
    let changed = !current || location.pathname !== path || !current.group.isConnected
    path = location.pathname
    for (const r of records) {
      if (
        r.type === 'childList' &&
        [...r.addedNodes, ...r.removedNodes].every((n) =>
          ['YSYX-SPACE', 'YSYX-MARGINS'].includes(n.nodeName),
        )
      )
        continue
      if (!current?.group.contains(r.target)) continue
      changed = true
      if (r.target === current.group) {
        for (const node of r.addedNodes) forgetBlock(node)
      } else {
        let block = r.target
        while (block.parentNode !== current.group) block = block.parentNode
        forgetBlock(block)
      }
    }
    if (changed) schedule()
  })
  observer.observe(document.body, { childList: true, subtree: true, characterData: true })
  window.addEventListener('popstate', schedule)
  window.addEventListener('pageshow', schedule)
}
export function menuRect() {
  return document.querySelector('.sidebar,.vp-sidebar')?.getBoundingClientRect()
}

export function headerBottom() {
  const nav = document.querySelector('.navbar,.vp-navbar')
  return nav && getComputedStyle(nav).position === 'fixed'
    ? Math.max(0, Math.ceil(nav.getBoundingClientRect().bottom))
    : 0
}
