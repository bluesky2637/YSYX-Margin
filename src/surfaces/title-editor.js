import { btn, el, protectUnsaved } from './dom.js'

export function editTitle(
  c,
  { label, value, limit, placeholder, hint, save, escapeCancels = false },
) {
  const panel = c.panel(label)
  const writing = c.use('writing')
  if (!writing) {
    el('small', panel, '', '请先启用「连续书写」以编辑标题')
    return
  }
  const field = writing.line(panel, value, {
    label,
    placeholder,
    cls: 'title-input',
    select: true,
    submit: () => submit.click(),
    cancel: escapeCancels ? () => discard.click() : undefined,
  })
  c.onDismiss(protectUnsaved(() => field.text().trim() !== value))
  const row = el('div', panel, 'row title-commands')
  el('small', row, '', hint)
  const cancel = c.guardPanel(
    async () => {
      const title = field.text().trim()
      if (title === value) return true
      if (title.length > limit) {
        c.say('标题最多 ' + limit + ' 个字符')
        return false
      }
      submit.disabled = discard.disabled = true
      try {
        if ((await save(title)) === false) return false
        value = title
        return field.text().trim() === title
      } finally {
        submit.disabled = discard.disabled = false
      }
    },
    () => false,
  )
  const discard = btn(row, '取消', cancel, '放弃这次标题修改')
  const submit = btn(
    row,
    '保存',
    () => {
      if (!submit.disabled && panel.isConnected) return c.close()
    },
    '保存标题 · Enter',
    'primary',
  )
  field.focus()
}
