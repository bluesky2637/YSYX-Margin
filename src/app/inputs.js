import { destination } from './actions.js'
import { clipboardInput } from './creation.js'
import { protectEditors } from '../sites/ysyx/shortcuts.js'
import { typing } from '../surfaces/dom.js'
export function listen({
  ui,
  pane,
  dock,
  layout,
  inputs,
  edit,
  dialogs,
  preview,
  empty,
  temporary,
  activate,
  fail,
  state,
  history,
  pasteTargets,
}) {
  const { host } = ui
  protectEditors(ui)
  const { close, dismiss } = dialogs
  const { site, hidden, mode, endMode, applyPending } = state
  const { travel, canTravel } = history
  // Wait for click, so a scroll, selection or drag cannot dismiss a note or
  // move the target out from under the pointer before its action runs.
  let interaction = 0
  function interact(target) {
    if (empty.contains(target) || preview.contains(target) || temporary.contains(target))
      interaction++
    preview.interact(target)
  }
  async function leaveCards(target, gate, fold = true) {
    const ticket = interaction
    const current = () => ticket === interaction
    if (gate && (!(await gate) || !current())) return
    if (empty.active() && !(await empty.leave(target, current))) return
    if (current() && fold && !preview.contains(target) && !(await preview.dismiss())) return
    if (current() && fold && temporary.active()) await temporary.leave(target, current)
  }
  ui.addEventListener('pointerdown', (e) => interact(e.target), true)
  ui.addEventListener(
    'click',
    (e) => {
      if (pane.contains(e.target) || e.target.closest('.toast,.storage-gate')) return
      const card = e.target.closest('.card,.paper')
      const gate = dialogs.guarded() && dismiss(card ? 'outside' : 'switch')
      if (!mode() && (card || dock.contains(e.target)))
        leaveCards(e.target, gate, !!card || temporary.active()).catch(fail)
    },
    true,
  )
  document.addEventListener(
    'click',
    (e) => {
      if (e.target === host) return
      const gate = dialogs.guarded() && dismiss('outside')
      if (!mode()) leaveCards(null, gate).catch(fail)
    },
    true,
  )
  document.addEventListener(
    'keydown',
    (e) => {
      if (!preview.active() && !empty.active() && !temporary.active()) return
      if (e.target === host) interact(ui.activeElement)
      const endEmpty =
        (e.ctrlKey || e.metaKey) && e.key === 'Enter' && empty.contains(ui.activeElement)
      if (
        (e.key !== 'Escape' && !endEmpty) ||
        e.isComposing ||
        e.keyCode === 229 ||
        e.defaultPrevented ||
        mode() ||
        !pane.hidden ||
        ui.querySelector('.assist,dialog[open]')
      )
        return
      if (
        e.target === host &&
        ((!preview.contains(ui.activeElement) &&
          !empty.contains(ui.activeElement) &&
          !temporary.contains(ui.activeElement)) ||
          ui.activeElement?.matches('select,input,textarea'))
      )
        return
      if (e.target !== host && typing(e.target)) return
      leaveCards(null, null, !endEmpty).catch(fail)
    },
    true,
  )
  let mouse = null
  function dispatch(type, e, p) {
    if (hidden() || !site() || mode()) return false
    for (const input of inputs) if (input.type === type && input.fn(e, p)) return true
    return false
  }
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!site() || e.target === host) return
      mouse = layout.point(e.clientX, e.clientY)
      if (!mode()?.pick) return
      const b = site().blocks[layout.nearest(e.clientY)],
        old = document.querySelector('[data-ys-mark]')
      if (b !== old) {
        old?.removeAttribute('data-ys-mark')
        b?.setAttribute('data-ys-mark', '')
      }
    },
    true,
  )
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target !== host) {
        activate('')
        if (!dialogs.guarded()) close()
        edit.finish()
      }
    },
    true,
  )
  ui.addEventListener('pointerdown', (e) => {
    if (dialogs.guarded() || e.target.closest('.toast,.storage-gate')) return
    if (
      !pane.contains(e.target) &&
      !dock.contains(e.target) &&
      !e.target.closest('.add-handle,.add-pop')
    )
      close()
    if (e.target.closest('.add-handle,.add-pop')) {
      dismiss()
    }
  })
  document.addEventListener(
    'click',
    (e) => {
      if (!site() || e.target === host || !mode()?.pick) return
      e.preventDefault()
      e.stopImmediatePropagation()
      Promise.resolve(mode().pick(layout.point(e.clientX, e.clientY))).catch(fail)
    },
    true,
  )
  document.addEventListener(
    'dblclick',
    (e) => {
      if (
        !site() ||
        e.target === host ||
        e.target.closest('a,button,textarea,input,nav,header,aside,[contenteditable]')
      )
        return
      const p = layout.point(e.clientX, e.clientY)
      if (p.free && dispatch('double', e, p)) e.preventDefault()
    },
    true,
  )
  document.addEventListener(
    'paste',
    (e) => {
      if (e.defaultPrevented || typing(e.target) || typing(ui.activeElement)) return
      try {
        const dest = destination({
          ...pasteTargets(),
          point: mouse ? layout.point(mouse.x, mouse.y) : null,
        })
        const data = clipboardInput(e, dest, host)
        if (data && dispatch('paste', data, dest)) {
          e.preventDefault()
          if (dest?.relatedTo || dest?.block || dest?.resolve) close()
        }
      } catch (err) {
        fail(err)
      }
    },
    true,
  )
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return
    if (e.key === 'Escape') {
      if (mode()?.cancel) return mode().cancel()
      endMode()
      close()
      activate('')
      return
    }
    if (typing(e.target) || typing(ui.activeElement) || hidden() || !site()) return
    const k = e.key.toLowerCase()
    if ((e.ctrlKey || e.metaKey) && ['y', 'z'].includes(k)) {
      const back = k === 'z' && !e.shiftKey
      if (!mode()?.undo && !canTravel(back)) return
      e.preventDefault()
      travel(back).catch(fail)
    }
  })
  window.addEventListener('pointerup', () => {
    applyPending()
  })
  window.addEventListener('keyup', applyPending)

  return {
    reset() {
      mouse = null
    },
  }
}
