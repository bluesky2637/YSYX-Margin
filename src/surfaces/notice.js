import { btn, el } from './dom.js'
export function notifications(ui) {
  const toast = el('div', ui, 'toast')
  toast.hidden = true
  toast.setAttribute('role', 'status')
  let timer
  return (message, action) => {
    clearTimeout(timer)
    toast.replaceChildren()
    toast.hidden = false
    el('span', toast, '', message)
    if (action) {
      const undo = btn(
        toast,
        action.label,
        async () => {
          if (undo.disabled) return
          undo.disabled = true
          try {
            await action.run()
          } finally {
            undo.disabled = false
          }
        },
        action.label,
        'notice-action',
      )
    }
    timer = setTimeout(
      () => {
        toast.hidden = true
        toast.replaceChildren()
      },
      action ? 9000 : 3500,
    )
  }
}
