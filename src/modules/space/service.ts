import type { Entry, ModuleContext, RegionService } from '../../contracts'
import { regionCollection } from '../../surfaces/region-collection'
import { paperReturn } from './return.js'
import { articleFrame } from './frame.js'
import { PaperLayout } from './layout/PaperLayout.js'
import { followToolbar } from './follow.js'
import { paperToolbar } from './toolbar.js'
import { widthControl } from './width-control.js'
import { moveControl } from './commands.js'

// Absence of the optional editor never removes stored writing.
function readOnly({ sheet }) {
  return {
    sync(n) {
      sheet.textContent = n
        ? [n.payload.text, '已关闭连续书写，启用后可查看完整内容。'].filter(Boolean).join('\n')
        : ''
    },
    dirty: () => false,
    flush: async () => true,
    tools() {},
    focus() {},
    dispose() {},
  }
}
function mount(
  c: ModuleContext,
  record: Entry,
  block: HTMLElement,
  returns: ReturnType<typeof paperReturn>,
) {
  const view = articleFrame(c, block, record)
  const writer = c.use('writing')?.mount({ sheet: view.sheet, tail: view.tail }) ?? readOnly(view)
  const layout = new PaperLayout()
  const navigation = returns.bind(record.id, view, writer)
  let previous, previousChildren, previousMode
  const display = paperToolbar(c, record.id, view, layout, writer, navigation)
  return {
    view,
    navigation,
    writer,
    layout,
    record,
    attached: view.attached,
    dispose() {
      returns.forget(record.id)
      writer.dispose()
      view.dispose()
    },
    sync(n: Entry, children: Map<string, Entry>) {
      const mode = c.display().arrangement
      if (
        n === previous &&
        mode === previousMode &&
        children.size === previousChildren.size &&
        [...children].every(([key, value]) => previousChildren.get(key) === value)
      )
        return
      previous = this.record = n
      previousMode = mode
      previousChildren = children
      layout.sync(n.layout, children, mode)
      view.sheet.hidden = !n.payload.writing || !!n.layout.collapsed
      writer.sync(view.sheet.hidden ? null : n)
      display(n, children.size)
    },
  }
}

export function articleRegions(c: ModuleContext) {
  const returns = paperReturn(c)
  const regions = regionCollection(
    (n) => n.kind === 'space',
    (n) => c.block(n),
    (n, block) => mount(c, n, block, returns),
  )
  c.scope.add(regions.dispose)
  const { get, values } = regions
  const follow = followToolbar(c, values)
  const service: RegionService = {
    async write(id, enable = false) {
      const region = get(id)
      if (!region || region.record.layout.collapsed || c.busy()) return
      if (!region.record.payload.writing) {
        if (!enable || !c.use('writing') || !(await c.finishEdit())) return
        const base = c.get(id)
        if (!base || base.deletedAt || base.layout.collapsed) return
        await c.update(base, { payload: { ...base.payload, writing: true, height: 150 } })
      }
      get(id)?.writer.focus()
    },
    reserveCanvas: (id) => get(id)?.view.reserveCanvas(),
    owns: regions.owns,
    sync: regions.sync,
    has: regions.has,
    record: (id) => get(id)?.record,
    rect: (id) => get(id)?.view.rect(),
    hit(x, y) {
      for (const { view, record } of values()) {
        const b = view.rect()
        if (
          b &&
          x >= b.left - 10 &&
          x <= b.left + b.width + 10 &&
          y >= b.top - 12 &&
          y <= b.bottom + 14
        )
          return record.id
      }
    },
    jump(id, read = false) {
      const r = get(id)
      if (!r) return false
      r.view.jump()
      if (read && r.record.layout.collapsed && r.record.payload.writing) {
        // An index visit is for reading, even when clicking the bar normally resumes typing.
        void r.navigation.open(true)
      }
      return true
    },
    begin() {
      const origin = c.ui.host.getBoundingClientRect()
      // Read all slots before positioning any frame. Interleaved writes and
      // reads force the browser to lay out the same article for every note.
      const frames = [...values()].map(({ view }) => ({ view, bounds: view.bounds() }))
      for (const { view, bounds } of frames) view.begin(origin, bounds)
    },
    arrange(id, items) {
      const { view, layout } = get(id)
      const result = layout.arrange(items, view.rect().width)
      view.measure(result.bottom)
      return result.positions
    },
    end() {
      for (const { view, record } of values()) view.sizeCanvas(record)
      const slots = [...values()].map(({ view, record }) => ({
        view,
        height: view.slotHeight(record),
      }))
      for (const { view, height } of slots) view.end(height)
      follow.schedule()
    },
    prepare(where, kind) {
      const r = get(where.layout?.layer?.id)
      const area = r?.view.rect()
      return area ? r.layout.prepare(where, c.display(), area.width, kind) : where
    },
    width: (id, span, preferred, n) => get(id).layout.width(span, preferred, n),
    paired: (id, card) => !!get(id)?.layout.slots.has(card),
    fixed: (id) => !!get(id)?.layout.manager.fixed,
    reference: (layer, h) => get(layer.id)?.layout.manager.reference(layer, h) ?? layer,
    project: (id, y) => get(id)?.layout.manager.project(y) ?? { y },
    settings(parent, n) {
      widthControl(c, parent, n, get(n.layout.layer?.id)?.layout)
      if (!values().next().done) moveControl(c, parent, n, service)
    },
  }
  return {
    service,
    reopen: (id: string) => get(id)?.navigation.open(),
    atBlock: (block: HTMLElement) => {
      for (const region of values()) if (region.view.block === block) return region.record
    },
  }
}
