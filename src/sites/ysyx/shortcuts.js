import { typing } from '../../surfaces/dom.js'

// Page-level typeahead and input listeners see the shadow host instead of
// the focused textbox. Let the native editor and its local handlers run first.
export function protectEditors(ui) {
  function local(event) {
    if (typing(event.target)) event.stopPropagation()
  }
  for (const type of [
    'beforeinput',
    'input',
    'compositionstart',
    'compositionupdate',
    'compositionend',
    'keypress',
    'keyup',
  ])
    ui.addEventListener(type, local)
  ui.addEventListener('keydown', (event) => {
    if (
      event.isComposing ||
      event.keyCode === 229 ||
      (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1)
    )
      local(event)
  })
}

// The page preference is optional and follows the workspace module's lifetime.
export function pageSearchPreference(c) {
  c.scope.on(
    document,
    'keydown',
    (event) => {
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.isComposing ||
        event.defaultPrevented
      )
        return
      if (event.target === c.ui.host || typing(event.target) || !c.active()) return
      if (c.display().slashSearch === 'off') event.stopPropagation()
    },
    true,
  )
}
