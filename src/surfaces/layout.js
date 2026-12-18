import { pageAnchor } from '../anchors/anchors.js'
import { marksOnly } from './reading.js'
import { marginLayout } from './MarginLayout.js'
import { regionGeometry, inRegion } from './regions.js'
import { resizeHeight } from '../data/viewport.js'
import { clamp } from './dom.js'
import { menuRect } from '../sites/ysyx/site.js'
export function layoutService({
  view,
  host,
  links,
  activate,
  busy,
  say,
  patch,
  fail,
  regions,
  workspace,
  reading,
  onLayout,
}) {
  let root,
    blocks = [],
    anchors = [],
    hide = false,
    raf,
    drag
  const spacers = new Map()
  function bounds() {
    const override = workspace()?.bounds()
    if (override) return override
    const r = root.getBoundingClientRect(),
      s = getComputedStyle(root)
    const l = r.left + parseFloat(s.paddingLeft),
      right = r.right - parseFloat(s.paddingRight)
    const menu = menuRect()
    const min = menu && menu.right <= l ? Math.max(0, menu.right) : 0
    const w = document.documentElement.clientWidth
    return { l, right, min, leftSpace: l - min - 26, rightSpace: w - right - 26, w }
  }
  function btop(b) {
    return b.getBoundingClientRect().top + parseFloat(getComputedStyle(b).paddingTop)
  }
  function nearest(y) {
    let dist = Infinity,
      i = 0
    blocks.forEach((b, k) => {
      const r = b.getBoundingClientRect(),
        d = Math.max(btop(b) - y, y - r.bottom, 0)
      if (d < dist) {
        i = k
        dist = d
      }
    })
    return i
  }
  const pageTop = () => root.getBoundingClientRect().top
  // Coordinates are relative to the article, never the text of a nearby block.
  function independent(where, top) {
    const l = where.layout
    return {
      anchor: pageAnchor(),
      layout: { ...l, dy: top - pageTop(), manual: true, compact: null, line: false },
    }
  }
  function placement(i, x, y, width, manual) {
    const g = bounds(),
      side = x < (g.l + g.right) / 2 ? 'left' : 'right'
    return {
      page: location.pathname,
      anchor: i == null ? pageAnchor() : anchors[i],
      layout: {
        side,
        width,
        dx: Math.max(0, side === 'left' ? g.l - 14 - x - width : x - g.right - 14),
        dy: manual ? y - (i == null ? pageTop() : btop(blocks[i])) : 0,
        manual,
        plain: true,
      },
    }
  }
  function point(x, y) {
    const region = regions()?.hit(x, y)
    if (region) return { x, y, free: true, region }
    const g = bounds(),
      left = x < g.l
    if (g.workspace)
      return { x, y, free: !!workspace().sideAt(g, x) && y >= root.getBoundingClientRect().top }
    return {
      x,
      y,
      free: ((left && x >= g.min + 4) || x > g.right) && y >= root.getBoundingClientRect().top,
    }
  }
  function bodyRect(i) {
    const g = bounds()
    return { left: g.l, top: i == null ? pageTop() : btop(blocks[i]), width: g.right - g.l }
  }
  function reference(n, h) {
    const layer = n.layout.layer
    if (!layer?.id || !h) return n.layout
    return { ...n.layout, layer: regions()?.reference(layer, h) ?? layer }
  }
  function beforeExpand(n) {
    const r = view.get(n.id)
    return reference(n, r?.previewHeight ?? r?.box.getBoundingClientRect().height)
  }
  function project(space) {
    const layer = space.layer
    if (layer?.id && space.manual) Object.assign(layer, regions()?.project(layer.id, layer.y))
    return space
  }
  function placeAt(p, width) {
    if (p?.region) {
      const record = regions()?.record(p.region)
      const rect = regions()?.rect(p.region)
      if (!rect || !record || record.page !== location.pathname)
        throw Error('留白位置已改变，请重新选择')
      const space = inRegion(
        p.region,
        rect,
        p.auto ? rect.left : p.x,
        p.auto ? rect.top + (p.autoStart ?? 0) : p.y,
        width,
        !p.auto,
        p.scalable,
      )
      space.layer.order = Date.now()
      return {
        anchor: p.independent ? pageAnchor() : record.anchor,
        page: record.page,
        layout: { side: 'right', plain: true, ...project(space) },
      }
    }
    if (p?.overlay) {
      const i = nearest(p.y + 9)
      const space = inRegion(null, bodyRect(i), p.x, p.y, width, true, true)
      return {
        anchor: anchors[i],
        page: location.pathname,
        layout: { side: 'right', plain: true, ...space },
      }
    }
    const g = bounds(),
      y = p?.y ?? innerHeight * 0.42,
      x = p?.x ?? g.right + 14
    const i = p?.independent ? null : nearest(y)
    if (!p?.free) {
      const spot = placement(i, g.right + 14, y, width, false)
      if (g.workspace) {
        const side = p?.workspaceSide || (g.rightSpace ? 'right' : 'left')
        if (p?.workspaceSide) workspace().target(side)
        spot.layout.side = side
      }
      return spot
    }
    if (g.workspace && !workspace().sideAt(g, x)) throw Error('请选择已展开的留白区域')
    const left = x < g.l
    const w = Math.min(width, Math.max(100, left ? g.leftSpace : g.rightSpace))
    return placement(
      i,
      clamp(x, left ? g.min + 10 : g.right + 14, left ? g.l - 14 - w : g.w - w - 10),
      y,
      w,
      true,
    )
  }
  function schedule() {
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0
        layout()
      })
  }
  const sizing = new ResizeObserver(schedule)
  function height(r, value) {
    if (!r.def.heightControl) return
    const reset = value == null && r.box.classList.contains('custom-height')
    if (value == null) r.box.style.removeProperty('--viewport-height')
    else r.box.style.setProperty('--viewport-height', value + 'px')
    r.box.classList.toggle('custom-height', value != null)
    if (reset) r.fit?.()
  }
  // Measure after all widths are applied. Optional regions arrange their own
  // children in local coordinates, independently of scrolling and other regions.
  function arrangeRegions(ready, service) {
    const groups = new Map()
    for (const r of ready) {
      const { layer, manual, width, collapsed } = reference(r.n, r.previewHeight)
      if (r.box.hidden || !r.area || !layer?.id) continue
      const { x, y } = regionGeometry(layer, r.area, layer.span ? width : r.w)
      if (!groups.has(layer.id)) groups.set(layer.id, [])
      groups.get(layer.id).push({
        id: r.n.id,
        x: x - r.area.left,
        y: y - r.area.top,
        width: r.w,
        height: r.box.getBoundingClientRect().height,
        auto: !manual && !layer.placed,
        side: layer.side,
        placed: layer.placed,
        collapsed: !!collapsed && r.previewHeight == null,
        rest: layer.rest,
        inset: layer.inset,
      })
    }
    const offsets = new Map()
    for (const [id, items] of groups) offsets.set(id, service.arrange(id, items))
    return offsets
  }
  function layout() {
    if (!root?.isConnected || drag) return
    workspace()?.layout(root, hide)
    const g = bounds(),
      origin = host.getBoundingClientRect(),
      narrow = Math.max(g.leftSpace, g.rightSpace) < 160
    const regionsUI = regions()
    const stackMargin = marginLayout(g)
    regionsUI?.begin()
    links.replaceChildren()
    // Sort within a placement surface. Missing optional surfaces use automatic margins.
    const manual = (n) => !!n.manual && (n.layer?.id ? regionsUI?.has(n.layer.id) : !narrow)
    const ready = [...view.values()].sort((a, b) => {
      const l = a.n.layout,
        r = b.n.layout
      return (
        Number(manual(r)) - Number(manual(l)) ||
        a.i - b.i ||
        (l.layer?.order || 0) - (r.layer?.order || 0) ||
        (a.n.createdAt || 0) - (b.n.createdAt || 0) ||
        a.n.id.localeCompare(b.n.id)
      )
    })
    const used = new Set()
    const prefs = reading()
    const local = []
    for (const r of ready) {
      const margin =
        !r.n.layout.layer || (r.n.layout.layer.id && !regionsUI?.has(r.n.layout.layer.id))
      const filtered = margin && marksOnly(prefs, r.n.kind, narrow)
      // A resize or a change from another tab must not hide a live edit.
      if (
        filtered &&
        !r.marksOnly &&
        (r.box.matches(':focus-within') || r.focused || r.previewHeight != null)
      )
        r.temporary = true
      if (!filtered) r.temporary = false
      r.marksOnly = filtered
      const closedLane = g.workspace && margin && !g[r.n.layout.side + 'Space']
      r.box.hidden = hide || !!r.suppressed || (filtered ? !r.temporary : !!closedLane)
      if (filtered && !r.temporary && !hide && !r.suppressed && r.n.revision)
        local.push([r.i, r.n.id, r.n.revision])
      r.overlay = filtered && (narrow || closedLane)
      // Only the inline layout on small screens needs a temporary spacer slot.
      // The slot is not persisted, used for matching, or required to reopen the note.
      if (r.n.anchor.type === 'page' && margin)
        r.i =
          narrow && !filtered && !r.n.layout.compact
            ? (r.i ?? nearest(pageTop() + r.n.layout.dy))
            : null
      r.box.classList.toggle('reading-overlay', !!r.overlay)
      if (r.box.hidden) continue
      r.firstPaint?.()
      if (r.pin) r.pin.hidden = filtered || r.previewHeight == null
      const side =
        g[r.n.layout.side + 'Space'] >= 160
          ? r.n.layout.side
          : g.rightSpace >= 160
            ? 'right'
            : 'left'
      r.side = side
      r.box.dataset.side = side
      height(r, r.n.layout.viewportHeight)
      const target = r.n.layout.layer
      const area = target && (target.id ? regionsUI?.rect(target.id) : bodyRect(r.i))
      r.area = area || null
      r.box.classList.toggle('on-article', !!area && !target.id)
      r.box.classList.toggle('in-region', !!area && !!target.id)
      r.fixed = !!(area && target.id && regionsUI.fixed(target.id))
      r.box.classList.toggle('arranged', r.fixed)
      r.box.classList.toggle('fit-preview', !!target?.fit)
      r.paired = !!(area && target.id && regionsUI.paired(target.id, r.n.id))
      const preferred = area
        ? regionGeometry(target, area, r.n.layout.width).width
        : narrow
          ? r.n.layout.compact
            ? Math.min(g.w - 20, r.n.layout.compact.width)
            : g.right - g.l
          : g.workspace &&
              r.def.stretchInMargin &&
              !r.n.layout.manual &&
              (!r.n.layout.collapsed || r.previewHeight != null)
            ? g[side + 'Space']
            : Math.min(g[side + 'Space'], r.n.layout.width)
      const w = r.overlay
        ? Math.min(510, g.w - 28)
        : area && target.id
          ? regionsUI.width(target.id, area.width, preferred, r.n)
          : preferred
      if (r.w !== w) {
        r.box.style.width = w + 'px'
        r.w = w
        r.fit?.()
      }
      if (!area && !r.overlay && narrow && !r.n.layout.compact) used.add(r.i)
    }
    for (const [i, b] of spacers)
      if (!used.has(i)) {
        b.remove()
        spacers.delete(i)
      }
    const offsets = arrangeRegions(ready, regionsUI)
    const stack = new Map()
    for (const r of ready) {
      if (r.box.hidden) continue
      const { i, box, side, w } = r,
        n =
          !r.area && r.n.layout.layer?.id
            ? { ...r.n.layout, manual: false, dx: 0, dy: 0 }
            : r.n.layout,
        b = blocks[i],
        h = r.area ? 0 : box.getBoundingClientRect().height
      const independent = r.n.anchor.type === 'page'
      if (!independent && !b?.isConnected) continue
      const top = independent ? pageTop() : btop(b)
      let x, y
      r.displacement = 0
      if (r.overlay) {
        x = (g.w - w) / 2
        y = independent
          ? Math.max(origin.top + 10, top + n.dy)
          : top + b.getBoundingClientRect().height + 44
      } else if (r.area) {
        const area = n.layer.id ? regionsUI.rect(n.layer.id) : bodyRect(i)
        const coords = regionGeometry(n.layer, area, n.width)
        x = coords.x
        y = coords.y
        if (n.layer.id) {
          const position = offsets.get(n.layer.id).get(r.n.id)
          x = area.left + position.x
          y = area.top + position.y
          if (n.manual || n.layer.placed) r.displacement = y - coords.y
        }
      } else if (narrow && n.compact) {
        x = clamp(n.compact.x * g.w, 10, g.w - w - 10)
        y = Math.max(origin.top + 10, top + n.compact.dy)
      } else if (narrow) {
        let z = spacers.get(i)
        if (!z) {
          z = document.createElement('ysyx-space')
          z.style.display = 'block'
          b.after(z)
          spacers.set(i, z)
        }
        const offset = (stack.get(i) || 0) + 32
        x = g.l
        y = z.getBoundingClientRect().top + offset
        stack.set(i, offset + h + 8)
      } else {
        const shift = clamp(n.dx, 0, g[side + 'Space'] - w)
        x = side === 'left' ? g.l - w - 14 - shift : g.right + 14 + shift
        y = Math.max(origin.top + 10, top + n.dy)
        const placed = stackMargin(side, y, w, h, n.manual, independent)
        y = placed.y
        if (placed.side !== side) {
          r.side = placed.side
          box.dataset.side = r.side
          x = r.side === 'left' ? g.l - w - 14 : g.right + 14
        }
        if (!independent && (n.line || (!n.manual && Math.abs(y - top) > 90))) {
          const a = r.side === 'left' ? g.l - 2 : g.right + 2,
            end = r.side === 'left' ? x + w : x
          const path = document.createElementNS(links.namespaceURI, 'path'),
            mid = (a + end) / 2 - origin.left
          path.setAttribute(
            'd',
            'M ' +
              (a - origin.left) +
              ' ' +
              (top + 9 - origin.top) +
              ' H ' +
              mid +
              ' V ' +
              (y + 12 - origin.top) +
              ' H ' +
              (end - origin.left),
          )
          path.setAttribute('stroke', r.tint || '#429989')
          path.setAttribute('stroke-width', '1.6')
          path.setAttribute('fill', 'none')
          links.append(path)
        }
      }
      box.style.left = x - origin.left + 'px'
      box.style.top = y - origin.top + 'px'
      r.narrow = !r.area && narrow
      r.tools.style.transform =
        'translateX(' +
        Math.round(r.side === 'right' ? Math.max(0, 222 - (x + w)) : Math.min(0, g.w - 222 - x)) +
        'px)'
    }
    regionsUI?.end()
    onLayout?.(local, prefs.local === 'yes')
    for (const [i, height] of stack) {
      const b = spacers.get(i)
      if (b.style.height !== height + 'px') {
        b.style.height = height + 'px'
        schedule()
      }
    }
  }
  function moveStart(e, r, corner = '') {
    if (e.button !== 0 || busy() || drag || r.focused) return
    if (r.fixed && corner !== 's') return say('请先在留白布局中恢复原布局，再移动或调整宽度')

    e.preventDefault()
    e.stopPropagation()
    activate(r.n.id)
    const a = r.box.getBoundingClientRect(),
      g = bounds(),
      orig = host.getBoundingClientRect()
    const control = e.currentTarget
    control.setPointerCapture(e.pointerId)
    const current = (drag = {})
    const base = r.n
    const verticalPart =
      corner &&
      r.def.heightControl &&
      !base.layout.collapsed &&
      r.body.querySelector('[data-viewport]')
    const initialHeight = verticalPart && verticalPart.getBoundingClientRect().height
    let newHeight = base.layout.viewportHeight
    let x = a.left,
      y = a.top,
      w = a.width,
      moved = false
    control.onpointermove = (ev) => {
      if (drag !== current) return
      const dx = ev.clientX - e.clientX,
        dy = ev.clientY - e.clientY
      if (!moved && (corner === 's' ? Math.abs(dy) : Math.abs(dx) + Math.abs(dy)) < 4) return
      if (verticalPart && (Math.abs(dy) >= 3 || newHeight != null)) {
        newHeight = resizeHeight(initialHeight, dy, corner, r.def.heightControl)
        height(r, newHeight)
      }
      if (corner === 's') {
        moved = true
        return
      }
      moved = true
      if (corner) {
        const factor = corner.includes('w') ? -dx : dx
        const vertical = ((corner.includes('n') ? -dy : dy) * a.width) / Math.max(1, a.height)
        const grow = !r.def.lockRatio || Math.abs(factor) > Math.abs(vertical) ? factor : vertical
        w = clamp(a.width + grow, r.def.minWidth || 90, g[r.side + 'Space'])
        x = corner.includes('w') ? a.right - w : a.left
      } else {
        x = a.left + dx
        y = a.top + dy
      }
      const left = corner ? r.side === 'left' : ev.clientX < (g.l + g.right) / 2
      const room = left ? g.leftSpace : g.rightSpace
      const over = corner ? r.area : regions()?.rect(regions()?.hit(ev.clientX, ev.clientY))
      if (
        over ||
        (r.area &&
          (corner || (ev.clientX >= g.l && ev.clientX <= g.right) || r.n.layout.layer.id === null))
      ) {
        const zone = over || r.area
        w = corner
          ? clamp(
              a.width + (corner.includes('w') ? -dx : dx),
              Math.min(zone.width, r.def.minWidth || 80),
              zone.width,
            )
          : Math.min(a.width, zone.width)
        if (corner) x = corner.includes('w') ? a.right - w : a.left
        x = clamp(x, zone.left, zone.left + zone.width - w)
        if ((over && (!corner || r.n.layout.layer?.id)) || r.n.layout.layer?.id)
          y = Math.max(zone.top, y)
      } else if (r.narrow) {
        w = corner
          ? clamp(a.width + (corner.includes('w') ? -dx : dx), r.def.minWidth || 90, g.w - 20)
          : a.width
        if (corner) x = corner.includes('w') ? a.right - w : a.left
        x = clamp(x, 10, g.w - w - 10)
      } else if (room >= 160) {
        if (!corner) w = Math.min(a.width, room)
        x = clamp(x, left ? g.min + 10 : g.right + 14, left ? g.l - 14 - w : g.w - 10 - w)
      } else {
        x = a.left
        y = corner ? a.top : a.top + dy
        w = a.width
      }
      r.box.style.width = w + 'px'
      if (corner.includes('n')) y = a.bottom - r.box.getBoundingClientRect().height
      r.box.style.left = x - orig.left + 'px'
      r.box.style.top = y - orig.top + 'px'
    }
    const end = async (ev) => {
      control.onpointermove =
        control.onpointerup =
        control.onpointercancel =
        control.onlostpointercapture =
          null
      if (drag !== current) return
      if (moved && ev.type === 'pointerup') {
        r.blockClick = Date.now() + 250
        const pageNote = base.anchor.type === 'page'
        const { side, width, dx, dy } = placement(pageNote ? null : r.i, x, y, w, true).layout
        try {
          // A height-only change must not detach an automatic card from its layout.
          if (
            corner === 's' ||
            (verticalPart &&
              corner.includes('s') &&
              Math.abs(w - a.width) < 1 &&
              Math.abs(x - a.left) < 1)
          ) {
            await patch(base, {
              layout: { ...reference(base, a.height), viewportHeight: newHeight },
            })
          } else {
            const target = base.layout.layer
            const id = corner ? target?.id : regions()?.hit(ev.clientX, ev.clientY)
            const zone = regions()?.rect(id)
            const stay =
              r.area &&
              (corner ||
                target?.id === null ||
                (g.workspace && !workspace().sideAt(g, ev.clientX)) ||
                (ev.clientX >= g.l && ev.clientX <= g.right) ||
                Math.max(g.leftSpace, g.rightSpace) < 160)
            // Resizing a displaced card must not save its temporary offset.
            // An explicit drag, by contrast, establishes a new anchor.
            const anchorY = corner && !r.paired ? y - r.displacement : y
            const next =
              zone || stay
                ? inRegion(
                    zone ? id : target.id,
                    zone || r.area,
                    x,
                    anchorY,
                    w,
                    true,
                    !!target?.span,
                  )
                : r.narrow
                  ? { compact: { x: x / g.w, dy, width: w } }
                  : { side, width, dx, dy, manual: true }
            if (next.layer?.id) {
              next.layer.token = crypto.randomUUID()
              if (
                target?.widthMode &&
                target.id === next.layer.id &&
                !r.paired &&
                target.side == null &&
                Math.abs(w - a.width) < 1
              ) {
                next.layer.widthMode = target.widthMode
                next.width = base.layout.width
              }
              if (!corner && target?.fit) next.layer.fit = true
              if (corner && !r.paired) {
                const ref = reference(base, a.height).layer
                if (ref.rest) next.layer.rest = ref.rest
                if (ref.inset != null) next.layer.inset = ref.inset
              } else {
                project(next)
                if (target?.id === next.layer.id && target.rest) next.layer.rest = target.rest
              }
            }
            if (!next.layer && g.workspace && !g[next.side + 'Space'])
              throw Error('请先展开目标侧栏')
            const anchor = zone && !pageNote ? regions().record(id).anchor : base.anchor
            await patch(base, {
              ...(anchor !== base.anchor ? { anchor } : {}),
              layout: {
                ...base.layout,
                layer: null,
                ...next,
                ...(verticalPart ? { viewportHeight: newHeight } : {}),
              },
            })
          }
        } catch (err) {
          fail(err)
        }
      }
      drag = null
      r.w = null
      layout()
    }
    control.onpointerup = control.onpointercancel = control.onlostpointercapture = end
  }

  function set(site, desc) {
    if (root !== site.root) workspace()?.hide()
    if (root !== site.root || blocks.some((x, i) => site.blocks[i] !== x)) {
      for (const z of spacers.values()) z.remove()
      spacers.clear()
      if (root) sizing.unobserve(root)
    }
    root = site.root
    blocks = site.blocks
    anchors = desc
    sizing.observe(root)
  }
  window.addEventListener('resize', schedule)
  document.addEventListener('load', schedule, true)
  document.addEventListener('transitionend', schedule, true)
  return {
    layout,
    bounds,
    schedule,
    moveStart,
    beforeExpand,
    placeAt,
    independent,
    set,
    point,
    btop,
    nearest,
    sizing,
    hide(v) {
      hide = v
      layout()
    },
  }
}
