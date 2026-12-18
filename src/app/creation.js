// One lazy placement per user gesture. A cancelled picker never creates a source mark.
export function insertionSession(point, width, { current, place, add }) {
  let placement,
    count = 0
  function check() {
    if (!current()) throw Error('页面或模块已变化，请重新添加')
  }
  async function target() {
    const p = point?.resolve ? await point.resolve() : point
    check()
    return place(p, width)
  }
  return async (payload, asset) => {
    check()
    const where = await (placement ??= target())
    check()
    const next = count++ ? { ...where, layout: { ...where.layout, manual: false } } : where
    return add(payload, next, asset)
  }
}

// Clipboard access must finish during the event. Lower-priority handlers only see rejected input.
export function clipboardInput(event, point, host) {
  const data = event.clipboardData
  if (!data) return
  const html = data.types?.includes('text/html') ? data.getData('text/html') : ''
  if (data.files.length && !/<table[\s>]/i.test(html))
    return { type: 'files', value: Array.from(data.files) }
  if (!point?.free || (event.target === host && !point.relatedTo && !point.resolve && !point.block))
    return
  const text = data.getData('text/plain')
  if (html) return { type: 'text', value: text, html }
  return text.trim() ? { type: 'text', value: text } : undefined
}

export function connectCard(def, services) {
  if (!def.create) return def
  const { input, fail, locationKey } = services
  function create(point, content, double = false) {
    const key = locationKey()
    const save = insertionSession(point, def.width, {
      ...services,
      place: double && services.placeFromDouble ? services.placeFromDouble : services.place,
      add: double && services.addFromDouble ? services.addFromDouble : services.add,
      current: () => services.current() && key === locationKey(),
    })
    return def.create(save, content)
  }
  function launch(point, content, double = false) {
    Promise.resolve()
      .then(() => create(point, content, double))
      .catch(fail)
    return true
  }
  if (def.double) input('double', (_, point) => launch(point, undefined, true))
  if (def.paste) {
    const { type, read, priority } = def.paste
    input(
      'paste',
      (data, point) => {
        if (data.type !== type) return false
        const content = read(data.value, data.html || '')
        return content != null && launch(point, content)
      },
      priority,
    )
  }
  return { ...def, create }
}
