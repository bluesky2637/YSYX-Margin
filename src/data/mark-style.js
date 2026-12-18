// The same schema drives controls, CSS Highlight rules, previews and offline HTML.
export const patterns = {
  fill: '底色高亮',
  solid: '实线',
  dotted: '点线',
  dashed: '虚线',
  double: '双线',
  wavy: '波浪线',
  strike: '删除线',
  both: '底色＋实线',
}
export const widths = { 1: '1 px', 2: '2 px', 3: '3 px' }
export const strength = { faint: '很淡', soft: '轻微', medium: '适中', strong: '清晰' }
export const isColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
export function colorField(label, initial) {
  return { type: 'color', label, initial }
}
export function markFields(hue, pattern, line = 'strong', prefix = '') {
  return {
    hue: colorField(prefix + '颜色', hue),
    pattern: { label: prefix + '样式', initial: pattern, choices: patterns },
    weight: { label: prefix + '线宽', initial: '1', choices: widths },
    line: { label: prefix + '深浅', initial: line, choices: strength },
  }
}
export function validMark(m) {
  return (
    !!m &&
    isColor(m.hue) &&
    [
      ['pattern', patterns],
      ['weight', widths],
      ['line', strength],
    ].every(([k, opts]) => typeof m[k] === 'string' && Object.hasOwn(opts, m[k]))
  )
}
export function rule(m) {
  if (!validMark(m)) return ''
  const { pattern, hue, weight, line } = m
  const alpha = { faint: '50', soft: '90', medium: 'b8', strong: 'f4' }[line]
  const tint = { faint: '28', soft: '47', medium: '72', strong: '98' }[line]
  if (pattern === 'fill') return 'background-color:' + hue + tint
  const style = pattern === 'both' || pattern === 'strike' ? 'solid' : pattern
  return (
    (pattern === 'both' ? 'background-color:' + hue + '33;' : '') +
    'text-decoration:' +
    (pattern === 'strike' ? 'line-through' : 'underline') +
    ' ' +
    style +
    ' ' +
    hue +
    alpha +
    ';text-decoration-thickness:' +
    weight +
    'px'
  )
}
export function previewMark(root, settings, text) {
  const sample = document.createElement('span')
  sample.style.cssText = rule(settings) + ';font-size:15px;line-height:2'
  sample.textContent = text
  root.append(sample)
}
