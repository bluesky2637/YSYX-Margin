import { headerBottom } from './site.js'
// All page-specific selectors live here. One scoped stylesheet owns the temporary
// override so leaving the workspace never restores a stale snapshot over VuePress.
export function siteAdapter() {
  const style = document.createElement('style')
  let root,
    signature = ''
  function reset() {
    style.remove()
    root?.removeAttribute('data-ys-reader')
    document.documentElement.removeAttribute('data-ys-workspace')
    root = null
    signature = ''
  }
  function apply(next, plan) {
    if (next !== root) {
      reset()
      root = next
    }
    const top = headerBottom()
    const { start, content, total } = plan
    const key = [start, content, total, top].join(',')
    if (signature !== key) {
      signature = key
      root.setAttribute('data-ys-reader', '')
      document.documentElement.setAttribute('data-ys-workspace', '')
      style.textContent = `
      html[data-ys-workspace]{overflow-x:auto!important;overflow-anchor:none;scroll-padding-top:${top + 58}px!important}
      html[data-ys-workspace] body{overflow:visible!important;min-width:${total}px!important;margin:0!important}
      html[data-ys-workspace] :is(.sidebar,.vp-sidebar,.sidebar-mask,.toggle-sidebar-button){display:none!important}
      html[data-ys-workspace] :is(#app,.theme-container,main.page:not([data-ys-reader])){max-width:none!important;width:${total}px!important;padding-inline:0!important;margin-inline:0!important;overflow:visible!important;transition:none!important}
      html[data-ys-workspace] [data-ys-reader]{display:flow-root!important;box-sizing:border-box!important;width:${content}px!important;max-width:none!important;min-width:0!important;margin-inline:${start}px 0!important;padding-inline:0!important;padding-top:${top + 58}px!important;transition:none!important}
      html[data-ys-workspace] [data-ys-reader] :is(h1,h2,h3,h4){scroll-margin-top:52px}
      @media (max-width:940px) {html[data-ys-workspace] .navbar .site-name{display:none!important}}
      html[data-ys-workspace] main.page :is(.page-meta,.page-nav){box-sizing:border-box!important;width:${content}px!important;margin-inline:${start}px 0!important;padding-inline:0!important}
      `
      if (!style.isConnected) document.head.append(style)
    }
    return top
  }
  return { apply, reset }
}
