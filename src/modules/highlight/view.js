import { el, btn, select } from '../../surfaces/dom.js'
import {
  colorField,
  markFields,
  patterns,
  widths,
  strength,
  previewMark,
  validMark,
} from '../../data/mark-style.js'
export const defaults = ['#ffdc53', '#71dbab', '#8ec5ff', '#ff9b9b']
export const names = ['黄色', '绿色', '蓝色', '红色']
export const colors = (prefs) => [prefs.hue, prefs.second, prefs.third, prefs.fourth]
export const highlightDisplay = {
  label: '原文标注',
  order: 4,
  help: '四个色块跟随全局设置。只想修改一处，可以选中文字再点「样式」。单独设置的标注会保留自己的样式。',
  fields: {
    ...markFields(defaults[0], 'fill', 'medium', '标注'),
    second: colorField('第二色', defaults[1]),
    third: colorField('第三色', defaults[2]),
    fourth: colorField('第四色', defaults[3]),
  },
  preview(root, prefs) {
    colors(prefs).forEach((hue, i) => {
      if (i) root.append('　')
      previewMark(root, { ...prefs, hue }, ['指令', '访存', '寄存器', '时钟'][i])
    })
  },
}
export function markValue(payload, prefs, source) {
  if (validMark(payload.custom)) return payload.custom
  if (payload.role && validMark(source)) return source
  return {
    hue: colors(prefs)[payload.color] || defaults[0],
    pattern: prefs.pattern,
    weight: prefs.weight,
    line: prefs.line,
  }
}
export function customize(c, initial, excerpt, apply) {
  const panel = c.panel('本处标注')
  panel.classList.add('mark-custom')
  const sample = el('div', panel, 'display-demo')
  const draft = {
    hue: initial.hue,
    pattern: initial.pattern,
    weight: initial.weight,
    line: initial.line,
  }
  const refresh = () => {
    sample.replaceChildren()
    previewMark(sample, draft, excerpt.slice(0, 85))
  }
  const row = el('label', panel, 'display-row', '标注颜色')
  const color = el('input', row)
  color.type = 'color'
  color.value = draft.hue
  color.setAttribute('aria-label', '本处颜色')
  color.oninput = () => {
    draft.hue = color.value
    refresh()
  }
  for (const [id, label, options] of [
    ['pattern', '样式', patterns],
    ['weight', '线宽', widths],
    ['line', '深浅', strength],
  ]) {
    const line = el('label', panel, 'display-row', label)
    const field = select(line, Object.entries(options), draft[id], (v) => {
      draft[id] = v
      refresh()
    })
    field.setAttribute('aria-label', '本处' + label)
  }
  refresh()
  const submit = btn(
    panel,
    '应用到此处',
    async () => {
      if (submit.disabled) return
      submit.disabled = true
      try {
        await apply({ ...draft })
        if (panel.isConnected) c.close()
      } finally {
        submit.disabled = false
      }
    },
    '仅修改这处选区',
    'primary',
  )
  btn(panel, '全局默认样式', c.openDisplay)
}
