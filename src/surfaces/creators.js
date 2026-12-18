import { btn } from './dom.js'
// A surface supplies only the target and how many buttons fit.
export function creatorButtons(
  c,
  parent,
  target,
  { limit = Infinity, title = '添加', className = '', prefix = '＋' } = {},
) {
  const tools = c.creators()
  function button(container, tool, overflow = false) {
    btn(
      container,
      (overflow ? '' : prefix) + tool.label,
      async () => {
        if (!(await c.finishEdit())) return
        const point = target()
        if (overflow) c.close()
        await tool.create(point)
      },
      title + tool.label,
      className,
    )
  }
  for (const tool of tools.slice(0, limit)) button(parent, tool)
  if (tools.length > limit)
    btn(parent, '其他…', () => {
      const list = c.panel(title)
      for (const tool of tools.slice(limit)) button(list, tool, true)
    })
  return tools.length
}
