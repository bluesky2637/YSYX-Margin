import { containsPoint } from '../../surfaces/hit.js'
import styles from './style.css'
import type { Module, Entry, Anchor } from '../../contracts'
import { el, btn, clamp } from '../../surfaces/dom.js'
import { highlightDisplay, colors, markValue, customize, names, defaults } from './view.js'
import { validMark, rule } from '../../data/mark-style.js'
const key = (i) => 'ysyx-v3-marker-' + i
export default {
  styles,
  id: 'highlight',
  display: highlightDisplay,
  journal: (n, prefs) => ({
    format: 'highlight',
    text: n.anchor.type === 'range' ? n.anchor.exact : n.summary,
    shade: n.payload.color,
    appearance: markValue(
      n.payload,
      prefs('highlight'),
      n.payload.role ? prefs(n.payload.role) : null,
    ),
  }),
  label: '原文高亮',
  description: '选中讲义文字，即可划线、换色、取消或关联',
  validate: (p) =>
    Number.isInteger(p.color) &&
    p.color >= 0 &&
    p.color < 4 &&
    (!p.custom || validMark(p.custom)) &&
    (!p.role || (typeof p.role === 'string' && /^[a-z][a-z0-9-]{0,35}$/.test(p.role))),
  activate(c) {
    const H = (window as any).Highlight,
      registry = (CSS as any).highlights
    if (!H || !registry) throw Error('请使用支持原文高亮的新版浏览器')
    const css = el('style', document.head)
    const styleFor = (payload) =>
      markValue(payload, c.display(), payload.role ? c.use(`mark.${payload.role}`)?.() : null)
    let flashTimer
    const flashName = 'ysyx-focus-range'
    const flashRule = '::highlight(' + flashName + '){background:#ffb145;color:#162e35}'
    const unflash = () => {
      clearTimeout(flashTimer)
      registry.delete(flashName)
    }
    c.provide('flashRange', (range) => {
      unflash()
      const mark = new H(range)
      mark.priority = 9
      registry.set(flashName, mark)
      flashTimer = setTimeout(unflash, 1500)
    })
    c.scope.add(unflash)
    const menu = el('div', c.ui, 'markMenu')
    menu.hidden = true
    menu.onmousedown = (e) => e.preventDefault()
    let spans: { n: Entry; r: Range }[] = [],
      timer
    const registered = new Set<string>()
    const clear = () => {
      for (const id of registered) registry.delete(id)
      registered.clear()
    }
    c.scope.add(() => {
      clearTimeout(timer)
      clear()
      css.remove()
      menu.remove()
    })
    // A save in the editor should not discard and locate every underline.
    // Navigation and article mutations always supply a fresh block list.
    let roots: HTMLElement[] | undefined
    let previous: { n: Entry; style: string }[] = []
    c.refresh(() => {
      const blocks = c.blocks()
      const active = c.hidden()
        ? []
        : c
            .data()
            .filter(
              (n) =>
                n.page === location.pathname &&
                n.kind === 'highlight' &&
                !n.deletedAt &&
                n.schemaVersion === 1,
            )
            .map((n) => ({ n, style: rule(styleFor(n.payload)) }))
      if (
        blocks === roots &&
        previous.length === active.length &&
        active.every(({ n, style }, i) => previous[i].n === n && previous[i].style === style)
      )
        return
      roots = blocks
      previous = active
      clear()
      spans = []
      const marks = new Map<string, { style: string; group: any }>()
      const custom = new Map<string, number>()
      for (const { n, style } of active) {
        const r = c.range(n.anchor)
        if (!r) continue
        let slot = n.payload.color
        if (n.payload.custom || n.payload.role) {
          if (!custom.has(style)) custom.set(style, 4 + custom.size)
          slot = custom.get(style)
        }
        const id = key(slot)
        if (!marks.has(id)) marks.set(id, { style, group: new H() })
        marks.get(id).group.add(r)
        spans.push({ n, r })
      }
      let rules = flashRule
      for (const [id, { style, group }] of marks) {
        group.priority = 3
        rules += '::highlight(' + id + '){' + style + '}'
        registry.set(id, group)
        registered.add(id)
      }
      if (css.textContent !== rules) css.textContent = rules
    })
    // Optional modules contribute actions without changing selection or paste semantics.
    c.provide('selection.occupied', (e) => spans.some((x) => containsPoint(x.r, e)))
    c.provide('selection.hit', (e) => {
      if (!spans.length) return null
      const pt = document.caretRangeFromPoint(e.clientX, e.clientY)
      if (!pt) return null
      return spans.find(
        (x) => x.r.isPointInRange(pt.startContainer, pt.startOffset) && containsPoint(x.r, e),
      )?.n
    })
    let activeTarget = null
    const hide = () => {
      activeTarget = null
      menu.hidden = true
    }
    c.provide('clearSelection', () => {
      if (!menu.hidden) window.getSelection()?.removeAllRanges()
      hide()
    })
    c.provide('selectionTarget', () => (menu.hidden ? null : activeTarget))
    function open(a: Anchor, r: Range, n?: Entry) {
      if (c.hidden() || c.busy()) return
      const rect = r.getClientRects()[0]
      if (!rect) return
      menu.replaceChildren()
      const done = () => {
        hide()
        window.getSelection()?.removeAllRanges()
      }
      const palette = colors(c.display())
      palette.forEach((v, i) => {
        const label = palette[i] === defaults[i] ? names[i] : '色块 ' + (i + 1) + ' · ' + v
        const b = btn(
          menu,
          '',
          async () => {
            done()
            if (n) await c.update(n, { payload: { color: i } })
            else await c.add({ color: i }, { anchor: a })
          },
          label,
          'sw' + (n?.payload?.color === i ? ' picked' : ''),
        )
        b.style.background = v
        b.setAttribute('aria-label', label)
      })
      const originPage = location.pathname
      btn(
        menu,
        '样式',
        () => {
          done()
          customize(
            c,
            styleFor(n?.payload || { color: 0 }),
            a.type === 'range' ? a.exact : a.q,
            async (custom) => {
              if (location.pathname !== originPage || !c.range(a)) return c.say('请重新选择原文')
              const payload = { color: n?.payload.color ?? 0, custom }
              if (n) await c.update(n, { payload })
              else await c.add(payload, { anchor: a })
            },
          )
        },
        '为这段文字单独选择颜色和线型',
        'mark-settings',
      )
      const resolve = async (role = '') => {
        done()
        if (n) return c.get(n.id)
        return c.add(role ? { color: 0, role } : { color: 0 }, { anchor: a })
      }
      if (a.type === 'range') {
        const available = c.selectionActions().filter((item) => item.matches(a.exact))
        for (const action of available)
          btn(
            menu,
            action.label,
            async () => {
              if (!(await c.finishEdit())) return
              if (action.invoke) {
                done()
                await action.invoke(a, n)
                return
              }
              const mark = await resolve(action.markRole)
              if (mark) await action.run(mark)
            },
            action.title,
            'context-action',
          )
      }
      const rel = c.use('relations')
      if (rel) {
        const origin = location.pathname
        activeTarget = {
          excerpt: a.type === 'range' ? a.exact : a.q,
          x: rect.left,
          y: rect.top,
          free: true,
          resolve: async () => {
            if (!c.active() || origin !== location.pathname || !c.range(a))
              throw Error('请在当前章节重新选择原文')
            const source = await resolve()
            if (!source || source.deletedAt) throw Error('原文高亮已移除，请重新选择')
            return { ...c.pointFor(source), free: true }
          },
        }
        rel.actions(menu, resolve, n, true)
        menu.title = '直接粘贴截图、文字或代码，可自动关联这段原文'
      }
      if (n) {
        btn(menu, '移除', () => {
          done()
          c.remove(n)
        })
        if (c.use('badgeSettings'))
          btn(menu, '状态', () => {
            done()
            c.use('badgeSettings')(c.panel('划线状态'), n)
          })
      }
      btn(menu, '×', hide, '收起')
      menu.hidden = false
      menu.style.left = clamp(rect.left, 6, innerWidth - menu.offsetWidth - 8) + 'px'
      menu.style.top =
        clamp(
          rect.top < menu.offsetHeight + 12 ? rect.bottom + 8 : rect.top - menu.offsetHeight - 7,
          5,
          innerHeight - menu.offsetHeight - 5,
        ) + 'px'
    }
    function selection() {
      if (c.busy() || c.hidden()) return hide()
      const a = c.selection()
      if (!a) return
      const r = c.range(a)
      if (!r) return
      const hit = spans.find(
        (x) =>
          x.r.compareBoundaryPoints(Range.START_TO_START, r) === 0 &&
          x.r.compareBoundaryPoints(Range.END_TO_END, r) === 0,
      )
      open(a, r, hit?.n)
    }
    c.scope.on(
      document,
      'pointerdown',
      (e) => {
        if (e.target !== c.ui.host) hide()
      },
      true,
    )
    c.scope.on(
      document,
      'pointerup',
      (e) => {
        if (c.busy() || e.target === c.ui.host || c.hidden() || e.button !== 0) return
        clearTimeout(timer)
        timer = setTimeout(() => {
          if (!window.getSelection()?.isCollapsed) return selection()

          const hit = spans
            .slice()
            .reverse()
            .find((x) => containsPoint(x.r, e))
          const actions = c.selectionActions()
          const options = actions.map((action) => action.choice?.(e)).filter(Boolean)
          if (options.length && !e.target.closest?.('a,button,input,textarea,[contenteditable]')) {
            const review = c.use('review.choice')?.(e)
            if (review) options.push(review)
            if (hit)
              options.push({ label: '原文标注', run: () => open(hit.n.anchor, hit.r, hit.n) })
            if (options.length > 1) {
              hide()
              menu.replaceChildren()
              for (const option of options)
                btn(menu, option.label, () => {
                  hide()
                  return option.run()
                })
              btn(menu, '×', hide, '收起')
              menu.hidden = false
              menu.style.left = clamp(e.clientX - 10, 6, innerWidth - menu.offsetWidth - 8) + 'px'
              menu.style.top = clamp(e.clientY + 14, 6, innerHeight - menu.offsetHeight - 6) + 'px'
              return
            }
          }
          if (actions.some((action) => action.hit?.(e))) return
          if (hit && c.use('review.direct')?.(e)) {
            hide()
            return
          }
          if (hit) open(hit.n.anchor, hit.r, hit.n)
        }, 15)
      },
      true,
    )
    c.scope.on(document, 'keyup', (e) => {
      if (e.key === 'Escape') hide()
      else if (e.shiftKey) selection()
    })
    c.scope.on(
      c.ui,
      'pointerdown',
      (e) => {
        if (!menu.contains(e.target) && !e.target.closest('.add-dock')) hide()
      },
      true,
    )
    c.scope.on(window, 'scroll', hide, true)
    c.scope.on(window, 'resize', hide)
    c.command({
      id: 'show',
      label: '划线',
      keywords: '高亮 颜色 标注',
      order: 40,
      run: () => {
        if (c.selection()) selection()
        else c.say('选中原文后点颜色，或直接粘贴截图、文字和代码')
      },
    })
  },
} satisfies Module
