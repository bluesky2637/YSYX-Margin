import { finishStroke } from './pen.js'
import { inkDisplay, penPatterns, strokeSizes } from './preferences.js'
import { dashArray } from '../../data/strokes.js'
import { inkBounds, decode } from '../../data/strokes.js'
import styles from './style.css'
import { sketchLinks } from './links.js'
import type { Module } from '../../contracts'
import { el, svg, btn, select } from '../../surfaces/dom.js'
type Stroke = { dash?: string; color: string; width: number; points: number[][] }
function lines(canvas, strokes) {
  canvas.replaceChildren()
  for (const s of strokes) {
    const path = svg(canvas, 'polyline')
    path.setAttribute('points', s.points.map((p) => p.join(',')).join(' '))
    path.setAttribute('stroke', s.color)
    path.setAttribute('stroke-width', String(s.width))
    if (dashArray(s)) path.setAttribute('stroke-dasharray', dashArray(s))
    path.setAttribute('stroke-linecap', 'round')
    path.setAttribute('stroke-linejoin', 'round')
    path.setAttribute('fill', 'none')
  }
}
function distance([x, y]: number[], [u, v]: number[], [a, b]: number[]) {
  const dx = a - u,
    dy = b - v,
    t = Math.max(0, Math.min(1, ((x - u) * dx + (y - v) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(x - u - t * dx, y - v - t * dy)
}
function translate(strokes, dx, dy, k = 1) {
  return strokes.map((s) => ({
    ...s,
    width: s.width * k,
    points: s.points.map(([x, y]) => [x * k + dx, y * k + dy]),
  }))
}
export default {
  styles,
  id: 'ink',
  display: inkDisplay,
  journal: (n) => ({ format: 'drawing', title: n.summary }),
  label: '手写绘图',
  optional: ['highlight'],
  description: '页边笔写旁注，正文笔可在原文或段间留白书写',
  validate: (p) => Number.isSafeInteger(p.count) && p.count > 0,
  summary: (p) => '手绘 · ' + p.count + ' 笔',
  activate(c) {
    const attachments = sketchLinks(c, (quote, mark) =>
      open(null, false, undefined, true, { quote, mark }),
    )
    let pending = false
    async function open(n = null, central = false, regionId?: string, auto = false, link = null) {
      const regions = c.use('regions')
      if (n) {
        const layer = n.layout.layer
        central = !!layer && (!layer.id || regions?.has(layer.id))
        regionId = central ? layer?.id : undefined
      }
      let selected = !!n || !!regionId
      function area() {
        if (regionId) return regions?.rect(regionId)
        const { l, right } = c.articleBounds()
        return { left: l, width: right - l, top: -Infinity, bottom: Infinity }
      }
      function classify(e: PointerEvent) {
        const p = c.point(e.clientX, e.clientY)
        if (p.region && regions?.fixed(p.region)) {
          c.say('请先在留白布局中恢复原布局，再手写')
          return false
        }
        const bounds = c.articleBounds()
        if (auto) {
          central = !!p.region || (e.clientX >= bounds.l && e.clientX <= bounds.right)
          if (!central && !p.free) return false
          auto = false
          label.textContent = central ? (p.region ? '留白手写' : '正文笔') : '页边笔'
        }
        if (!central) {
          if (!n && (!p.free || p.region)) {
            c.say('页边笔从两侧留白起笔，正文请用“正文笔”')
            return false
          }
          return true
        }
        if (!p.region && (e.clientX < bounds.l || e.clientX > bounds.right)) {
          c.say('请在正文范围内起笔')
          return false
        }
        if (!selected) {
          regionId = p.region
          selected = true
        }
        if (p.region !== regionId) {
          c.say('请先完成本次手写，再切换书写区域')
          return false
        }
        return true
      }
      let current: Stroke[] = [],
        box,
        fig
      if (n) {
        box = c.surface(n.id)
        fig = box?.querySelector('.ink-art')
        if (!fig) return
        const data = decode(await c.asset(n.assetIds[0]))
        const b = fig.getBoundingClientRect(),
          origin = c.ui.host.getBoundingClientRect()
        current = translate(
          data,
          b.left - origin.left,
          b.top - origin.top,
          b.width / inkBounds(data).width,
        )
        box.style.visibility = 'hidden'
      }
      const layer = el('div', c.ui, 'sheet'),
        bar = el('div', c.ui, 'palette'),
        canvas = svg(c.ui) as SVGSVGElement
      canvas.setAttribute('class', 'links')
      canvas.style.zIndex = '45'
      lines(canvas, current)
      const undo: Stroke[][] = [],
        redo: Stroke[][] = []
      let live,
        dirty = false,
        erase = false
      const cancel = () => {
        if (pending) return
        if (!dirty || confirm('放弃本次尚未完成的笔迹？')) end()
      }
      const history = (back) => {
        if (live) return
        const from = back ? undo : redo,
          to = back ? redo : undo
        if (!from.length) return
        to.push(current)
        current = from.pop()
        dirty = true
        lines(canvas, current)
      }
      const release = regionId && !n ? regions?.reserveCanvas?.(regionId) : undefined
      const end = c.mode(
        () => {
          release?.()
          canvas.remove()
          bar.remove()
          layer.remove()
          if (box) box.style.visibility = ''
          pending = false
        },
        history,
        cancel,
      )
      const label = el(
        'strong',
        bar,
        '',
        auto ? '自动识别' : central ? (regionId ? '留白手写' : '正文笔') : '页边笔',
      )
      const mini = btn(
        bar,
        '收起工具',
        () => {
          const minimal = bar.classList.toggle('compact-ink')
          mini.textContent = minimal ? '展开工具' : '收起工具'
        },
        '切换画笔工具栏大小',
        'ink-minimize',
      )
      const color = el('input', bar)
      color.type = 'color'
      const prefs = c.display()
      color.value = prefs.pen
      color.title = '笔迹颜色'
      const size = select(bar, Object.entries(strokeSizes), prefs.size, () => {})
      size.setAttribute('aria-label', '画笔粗细')
      const dash = select(bar, Object.entries(penPatterns), prefs.dash, () => {})
      dash.setAttribute('aria-label', '笔迹线型')
      const rubber = btn(
        bar,
        '橡皮',
        () => {
          erase = !erase
          rubber.classList.toggle('on', erase)
        },
        '擦去碰到的整笔',
      )
      btn(bar, '撤一笔', () => history(true))
      btn(bar, '重做', () => history(false))
      const option = el('label', bar, 'ink-after')
      const fold = el('input', option)
      fold.type = 'checkbox'
      fold.checked = !!link && prefs.fold === 'yes'
      option.append('完成后收起')
      btn(bar, '取消', cancel)
      const done = btn(
        bar,
        '完成手绘',
        async () => {
          if (pending) return
          if (!current.length) {
            if (n && confirm('移除整张手绘？')) c.remove(n)
            end()
            return
          }
          const b = inkBounds(current),
            o = c.ui.host.getBoundingClientRect()
          const p = {
            x: b.left + o.left - 1,
            y: b.top + o.top - 1,
            free: true,
            region: regionId,
            overlay: central && !regionId,
            scalable: central,
          }
          const w = c.place(p, Math.min(b.width + 2, 2500))
          const file = JSON.stringify(translate(current, -b.left, -b.top))
          const payload = { count: current.length }
          pending = done.disabled = true
          try {
            if (n) {
              const location = central
                ? { anchor: w.anchor, layout: { ...n.layout, ...w.layout } }
                : { layout: { ...n.layout, width: w.layout.width } }
              await c.update(
                n,
                { payload, ...location, layout: { ...location.layout, collapsed: fold.checked } },
                file,
              )
            } else {
              if (link) {
                w.extensions = {
                  quote: link.quote,
                  ...(link.mark ? { relatedIds: [link.mark.id] } : {}),
                }
              }
              w.layout.collapsed = fold.checked
              await c.add(payload, w, file)
            }
            if (fold.checked)
              c.say(
                link || n?.extensions.quote
                  ? '已收起，点原文下的短划线展开'
                  : '已收起，点手绘标签展开',
              )
            end()
          } finally {
            pending = done.disabled = false
          }
        },
        '保存独立笔迹并退出',
        'primary',
      )
      const point = (e) => {
        const o = c.ui.host.getBoundingClientRect()
        if (!central) return [e.clientX - o.left, e.clientY - o.top]
        const a = area()
        if (!a) return [e.clientX - o.left, e.clientY - o.top]
        const pad = regionId ? 11 : 0
        return [
          Math.min(a.left + a.width - 11, Math.max(a.left + 11, e.clientX)) - o.left,
          Math.min(a.bottom - pad, Math.max(a.top + pad, e.clientY)) - o.top,
        ]
      }
      function eraseAt(p) {
        current = current.filter(
          (s) => !s.points.some((t, i) => i && distance(p, t, s.points[i - 1]) < 8 + s.width / 2),
        )
        lines(canvas, current)
      }
      layer.onpointerdown = (e) => {
        if (live || pending || e.button !== 0 || !classify(e)) return
        e.preventDefault()
        layer.setPointerCapture(e.pointerId)
        undo.push(current)
        if (undo.length > 100) undo.shift()
        redo.length = 0
        dirty = true
        const p = point(e)
        live = { id: e.pointerId, erase }
        if (erase) return eraseAt(p)
        current = [
          ...current,
          {
            width: +size.value,
            color: color.value,
            dash: dash.value,
            points: [p, [p[0] + 0.01, p[1]]],
          },
        ]
        lines(canvas, current)
      }
      layer.onpointermove = (e) => {
        if (live?.id !== e.pointerId) return
        const p = point(e)
        if (live.erase) return eraseAt(p)
        current.at(-1).points.push(p)
        const pair = canvas.createSVGPoint()
        pair.x = p[0]
        pair.y = p[1]
        ;(canvas.lastElementChild as SVGPolylineElement).points.appendItem(pair)
      }
      layer.onpointerup = layer.onpointercancel = (e) => {
        if (live?.id !== e.pointerId) return
        if (!live.erase && e.type === 'pointerup') {
          const stroke = current.at(-1)
          if (!stroke) {
            live = null
            return
          }
          finishStroke(stroke)
          canvas.lastElementChild?.setAttribute(
            'points',
            stroke.points.map((p) => p.join(',')).join(' '),
          )
        }
        live = null
      }
      c.say(
        auto
          ? '在正文、页边或留白处落笔，第一笔决定本次书写区域'
          : central
            ? regionId
              ? '在这块留白里书写，点“完成手绘”保存'
              : '在正文或段间留白起笔，点“完成手绘”保存'
            : '在一侧页边起笔，完成后仍可编辑',
      )
    }
    c.command({
      id: 'auto',
      label: '画笔',
      keywords: '手写 绘图',
      order: 10,
      group: 'primary',
      run: () => open(null, false, undefined, true),
    })
    c.command({
      id: 'margin',
      label: '页边笔',
      keywords: '画笔 侧边 手写',
      order: 50,
      run: () => open(),
    })
    c.command({
      id: 'article',
      label: '正文笔',
      keywords: '画笔 中央 圈画',
      order: 51,
      run: () => open(null, true),
    })
    c.provide('marginPen', () => open())
    c.provide('centralPen', (id: string) => open(null, true, id))
    c.card({
      width: 280,
      lockRatio: true,
      parked: attachments.parked,
      edit: open,
      render(body, n, a) {
        const art = svg(body)
        art.setAttribute('class', 'ink-art')
        art.style.cssText = 'display:block;width:100%;touch-action:none;cursor:grab'
        art.onpointerdown = a.drag
        art.ondblclick = a.edit
        // Overlay strokes are the only part of the drawing that takes pointer events.
        art.setAttribute('aria-label', '手写笔迹，双击继续编辑')
        c.asset(n.assetIds[0])
          .then((file) => {
            const strokes = decode(file),
              b = inkBounds(strokes)
            art.setAttribute('viewBox', '0 0 ' + b.width + ' ' + b.height)
            lines(art, strokes)
          })
          .catch(a.fail)
      },
    })
  },
} satisfies Module
