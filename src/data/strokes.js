export function inkBounds(strokes) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity
  for (const s of strokes)
    for (const [x, y] of s.points) {
      left = Math.min(left, x - 9)
      top = Math.min(top, y - 9)
      right = Math.max(right, x + 9)
      bottom = Math.max(bottom, y + 9)
    }
  return { left, top, width: Math.max(86, right - left), height: bottom - top }
}
export function decode(s) {
  const strokes = JSON.parse(s)
  if (
    !Array.isArray(strokes) ||
    !strokes.length ||
    !strokes.every(
      (v) =>
        /^#[0-9a-f]{6}$/i.test(v.color) &&
        Number.isFinite(v.width) &&
        v.width > 0 &&
        v.width <= 100 &&
        Array.isArray(v.points) &&
        v.points.length &&
        v.points.every((p) => p.length === 2 && p.every(Number.isFinite)),
    )
  )
    throw Error('无法读取笔迹')
  return strokes
}
export function dashArray(s) {
  if (s.dash === 'dashed') return 3 * s.width + ' ' + 2.2 * s.width
  if (s.dash === 'dotted') return '0.01 ' + 2.3 * s.width
  return ''
}

export function drawing(data) {
  const strokes = decode(data),
    box = inkBounds(strokes)
  const paths = strokes
    .map(
      (s) =>
        '<polyline stroke="' +
        s.color +
        '" stroke-width="' +
        s.width +
        (dashArray(s) ? '" stroke-dasharray="' + dashArray(s) : '') +
        '" points="' +
        s.points.map((p) => p.join(',')).join(' ') +
        '"/>',
    )
    .join('')
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
    [box.left, box.top, box.width, box.height].join(' ') +
    '" width="' +
    Math.ceil(box.width) +
    '" height="' +
    Math.ceil(box.height) +
    '" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    paths +
    '</svg>'
  )
}
