import { versionChanges } from '../data/compare.js'
import { temporaryCards } from './reading.js'
import { cardPreview } from './card-preview.js'
import { cardTitle } from './card-title.js'
import { FocusView } from './FocusView.js'
import { el, btn } from './dom.js'
import { disclosure } from './disclosure.js'
import { scrollMemory } from './scroll-memory.js'
import { locate } from '../anchors/anchors.js'
export function cardSurface({
  ui,
  view,
  cards,
  layout,
  cap,
  activate,
  setFold: persistFold,
  finish,
  records,
  descriptor,
  name,
  panel,
  close,
  display,
  rebind,
  fail,
  enabled,
}) {
  const focus = FocusView({ ui, finish, relayout: layout.schedule })
  const rememberScroll = scrollMemory()
  const preview = cardPreview({ finish, paint, relayout: layout.schedule })
  const temporary = temporaryCards(view, finish, layout)
  const writingPrefs = () => display.read('writing')
  async function addFromDouble(def, add, payload, where, asset) {
    if (!def.previewOnExpand) return add(payload, where, asset)
    const prefs = writingPrefs()
    const fold = prefs.doubleExit === 'fold'
    const target = fold ? { ...where, layout: { ...where.layout, collapsed: true } } : where
    const n = await add(payload, target, asset, prefs.blankExit !== 'keep')
    const r = view.get(n.id)
    if (fold && r) await preview.show(r)
    return n
  }
  const empty = {
    active: records.blanks.active,
    contains: (target) => !!records.blanks.get(target?.closest?.('.card')?.dataset.id),
    async leave(target, current) {
      const candidates = records.blanks
        .visible()
        .filter((n) => !view.get(n.id)?.box.contains(target))
      if (!candidates.length) return true
      if (!(await finish()) || !current()) return false
      for (const n of candidates) {
        if (!records.blanks.get(n.id)) continue
        const r = view.get(n.id)
        if (!r?.live?.canDiscard?.() || !records.blanks.discard(n.id)) return false
      }
      return true
    },
  }
  async function setFold(id, collapsed) {
    const r = view.get(id)
    if (collapsed && records.blanks.get(id)) {
      if (!(await finish())) return false
      if (records.blanks.get(id)) return !!r?.live?.canDiscard?.() && records.blanks.discard(id)
    }
    if (collapsed && r?.temporary) {
      const ok = r.previewHeight != null ? await preview.dismiss() : await finish()
      if (ok) {
        r.temporary = false
        layout.layout()
      }
      return ok
    }
    if (collapsed && r?.previewHeight != null) return preview.dismiss()
    return persistFold(id, collapsed)
  }
  function toggle(id, collapsed) {
    const r = view.get(id)
    if (!collapsed && r?.def.previewOnExpand && writingPrefs().expandedExit !== 'keep')
      return preview.show(r)
    return setFold(id, collapsed)
  }
  const { remove, change, adjust, restoreVersion } = records
  function reveal(id) {
    const r = view.get(id)
    if (!r) return
    if (r.marksOnly && !r.def.mount) return
    temporary.show(r)
    activate(id)
    const rect = r.box.getBoundingClientRect()
    if (
      !r.n.layout.layer &&
      cap.get('workspace')?.bounds() &&
      (rect.left < 0 || rect.right > innerWidth)
    )
      r.box.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    if (rect.top > innerHeight - 90 || rect.bottom < 25)
      r.box.scrollIntoView({ block: 'center', behavior: 'instant' })
  }
  function detach(id) {
    const r = view.get(id)
    preview.forget(r)
    focus.restore(r)
    r.live?.dispose()
    layout.sizing.unobserve(r.box)
    r.box.remove()
    view.delete(id)
  }
  function mount(n, i, def) {
    const box = el('div', ui, 'card'),
      tools = el('div', box, 'tools')
    const r = { n, i, def, box, tools, dirty: true, body: el('div', box) }
    box.dataset.kind = n.kind
    box.dataset.id = n.id
    box.onpointerdown = () => activate(n.id)
    const h = el('span', tools, 'grip', '⠿')
    h.title = '拖动位置'
    h.onpointerdown = (e) => layout.moveStart(e, r)
    if (def.edit) r.editButton = btn(tools, '编辑', () => def.edit(r.n), '编辑', 'card-edit')
    // Keep the toolbar mounted until click. Finishing on pointerdown can
    // destroy the button before the browser dispatches the click.
    const afterEdit = (action) => async (event) => {
      if (!r.live || ((await finish()) && box.isConnected)) return action(event)
    }
    const relations = cap.get('relations')
    if (relations) {
      r.relate = btn(
        tools,
        '关联',
        afterEdit((e) => relations.open(r.n, e.shiftKey)),
        '关联本页笔记',
      )
      r.relate.classList.add('rel-trigger')
    }
    if (def.heightControl) {
      r.zoom = btn(tools, '⛶', () => focus.open(r, name(r.n)), '放大阅读', 'focus-open')
      r.zoom.setAttribute('aria-label', '放大阅读')
    }
    if (def.previewOnExpand)
      r.pin = btn(
        tools,
        '保持展开',
        () => persistFold(n.id, false),
        '点到别处时仍保持展开',
        'keep-open',
      )
    r.fold = disclosure(tools, n.id, toggle, '此卡片', 'fold-btn')
    btn(
      tools,
      '设置',
      afterEdit(() => settings(r)),
    )
    btn(
      tools,
      '×',
      afterEdit(() => remove(r.n)),
      '移入回收站',
    )
    for (const side of ['nw', 'ne', 'sw', 'se'])
      el('div', box, 'handle ' + side).onpointerdown = (e) => layout.moveStart(e, r, side)
    if (def.heightControl) {
      const foot = el('div', box, 'card-foot')
      const move = el('span', foot, 'tail-move', '⠿ 移动')
      move.title = '拖动整张卡片'
      move.onpointerdown = (e) => layout.moveStart(e, r)
      const handle = el('span', foot, 'tail-height', '↕ 高度')
      handle.title = '上下拖动调高度，双击恢复自动高度'
      handle.onpointerdown = (e) => layout.moveStart(e, r, 's')
      handle.ondblclick = () => adjust(r.n, { viewportHeight: null })
    }
    layout.sizing.observe(box)
    // Avoid mounting Tiptap and decoding images for dozens of hidden notes.
    // Once a card is opened, the ordinary sync path keeps its live editor intact.
    r.firstPaint = () => {
      delete r.firstPaint
      r.dirty = false
      paint(r)
      if (r.relate) cap.get('relations')?.decorate(r, r.n)
    }
    view.set(n.id, r)
    return r
  }
  function paint(r) {
    const { body, box, n, def } = r,
      l = n.layout
    if (!l.collapsed) preview.forget(r)
    const collapsed = !!l.collapsed && r.previewHeight == null
    if (r.pin) r.pin.hidden = r.marksOnly || r.previewHeight == null
    box.classList.toggle('plain', !!l.plain)
    box.classList.toggle('folded', collapsed)
    r.fold(collapsed)
    if (r.zoom) r.zoom.hidden = collapsed
    if (r.editButton) r.editButton.hidden = !!(def.ownEdit || collapsed)
    const badge = cap.get('badge')?.(n)
    r.tint = badge?.color
    box.style.setProperty('--dot', r.tint || '#8aa39c')
    // Live editors own their DOM. Patching a record must preserve selection,
    // IME composition, unsaved changes and the editor's undo history.
    if (r.live && !collapsed) {
      r.live.sync(n)
      return
    }
    r.live?.dispose()
    r.live = null
    body.replaceChildren()
    const title = collapsed && def.foldTitle?.(n)
    if (title) {
      const meta = [n.conflict ? '冲突副本' : '', badge?.name].filter(Boolean).join(' · ')
      cardTitle(body, title, () => toggle(n.id, false), true, meta)
    } else if (n.conflict || badge || collapsed)
      btn(
        body,
        [n.conflict ? '冲突副本' : '', badge?.name, collapsed ? name(n).slice(0, 26) : '']
          .filter(Boolean)
          .join(' · '),
        (event) => {
          if (!collapsed) return settings(r)
          // detail 0 is a keyboard or assistive activation. The toolbar's
          // explicit expand button also always works in one action.
          if (def.previewOnExpand && writingPrefs().summaryOpen === 'double' && event.detail === 1)
            return
          return toggle(n.id, false)
        },
        collapsed
          ? def.previewOnExpand && writingPrefs().summaryOpen === 'double'
            ? '双击展开'
            : '展开'
          : '设置',
        'pill',
      )
    if (collapsed) return
    try {
      if (def.mount) {
        r.live = def.mount(body, n)
        return
      }
      def.render(body, n, {
        drag: (e) => layout.moveStart(e, r),
        edit: () => def.edit?.(n),
        update: (p) => change(n, p),
        fail,
      })
      if (def.heightControl) {
        const viewport = body.querySelector(def.heightControl.selector)
        if (!viewport) throw Error('找不到可调整高度的内容区域 · ' + n.kind)
        viewport.dataset.viewport = ''
        rememberScroll(viewport, n.id)
      }
    } catch (e) {
      el('small', body, 'warn', '展示失败，原记录已保留')
      console.error(e)
    }
  }
  async function history(n) {
    const p = panel('历史版本 · 最近 10 次')
    const versions = await records.versions(n.id)
    if (!versions.length) el('small', p, '', '暂无历史版本')
    for (const v of versions) {
      const d = el('div', p, 'item')
      el('small', d, '', new Date(v.updatedAt).toLocaleString())
      el('div', d, '', name(v).slice(0, 100))
      const compare = el('details', d, 'history-diff')
      el('summary', compare, '', '与当前版本比较')
      compare.ontoggle = () => {
        if (!compare.open || compare.children.length > 1) return
        const { attachments, parts } = versionChanges(v, n)
        if (attachments) el('small', compare, '', '图片或手写附件有变化')
        if (!parts.length) el('small', compare, '', '标题与正文文字相同，格式或位置可能有变化。')
        else {
          el('small', compare, '', '划掉的是旧文字，下划线是当前新增文字。')
          const body = el('div', compare, 'changes')
          for (const part of parts)
            el(part.added ? 'ins' : part.removed ? 'del' : 'span', body, '', part.value)
        }
      }
      btn(d, '恢复此版本', async () => {
        if (!confirm('恢复选中版本？当前版本将进入历史记录。')) return
        await restoreVersion(n, v)
        close()
      })
    }
  }
  function settings(r) {
    const n = r.n,
      p = panel('笔记设置'),
      l = n.layout
    const independent = n.anchor.type === 'page'
    cap.get('badgeSettings')?.(p, n)
    const row = el('div', p, 'row')
    const collapsed = !!l.collapsed && r.previewHeight == null
    btn(row, collapsed ? '展开' : '收起', () => {
      close()
      return toggle(n.id, !collapsed)
    })
    for (const [name, values] of [
      ...(!l.layer && !independent ? [[l.line ? '去掉连线' : '连线', { line: !l.line }]] : []),
      [l.plain ? '显示底色' : '透明背景', { plain: !l.plain }],
      [
        l.layer ? '移至页边' : '换边',
        {
          side: l.layer ? 'right' : r.side === 'left' ? 'right' : 'left',
          dx: 0,
          layer: null,
          ...(l.layer ? { dy: 0, manual: false, compact: null } : {}),
        },
      ],
      [
        '自动排列',
        {
          dx: 0,
          dy: 0,
          manual: false,
          compact: null,
          ...(l.layer?.id
            ? {
                layer: {
                  id: l.layer.id,
                  span: l.layer.span,
                  ...(l.layer.widthMode ? { widthMode: l.layer.widthMode } : {}),
                  x: 0,
                  y: 0,
                  token: crypto.randomUUID(),
                },
              }
            : {}),
        },
      ],
    ])
      btn(row, name, () => {
        close()
        return adjust(n, values).then(() => {
          if (values.side) return cap.get('workspace')?.reveal(values.side)
        })
      })
    if (r.def.heightControl)
      btn(row, '自动高度', () => {
        adjust(n, { viewportHeight: null })
        close()
      })
    btn(row, '显示设置', () =>
      display.open(
        r.def.previewOnExpand
          ? 'writing'
          : descriptor(n.kind)?.display
            ? n.kind
            : r.relate
              ? 'relations'
              : n.kind,
      ),
    )
    if (r.relate) btn(row, '管理关联', () => cap.get('relations')?.open(r.n))
    cap.get('regions')?.settings(p, n)
    r.def.settings?.(p, n)
    el('small', p, 'item', independent ? '独立笔记 · 未关联段落' : n.anchor.q.slice(0, 110))
    btn(p, independent ? '关联段落' : '重新关联段落', () => rebind(n))
    if (!independent && n.kind === 'text' && !l.layer)
      btn(
        p,
        '取消段落关联',
        async () => {
          const top = r.box.getBoundingClientRect().top
          await records.update(n, layout.independent(n, top))
          close()
        },
        '保留标题、正文和手动关联，移除段落定位和虚线',
      )
    btn(p, '历史版本', () => history(n))
    if (n.conflict)
      btn(p, '已核对', () => {
        change(n, { conflict: false })
        close()
      })
  }

  function sync(records, { hidden, page, anchors, ranges }) {
    const seen = new Set()
    const missing = []
    const regions = cap.get('regions')
    regions?.sync(
      hidden ? [] : records.filter((n) => !n.deletedAt && n.page === page && n.schemaVersion === 1),
    )
    cap.get('relations')?.prepare(records)
    for (const n of records) {
      if (n.deletedAt || n.page !== page || n.schemaVersion !== 1 || !enabled(n.kind)) continue
      if (n.anchor.type === 'range') {
        if (!ranges.find(n.anchor)) missing.push(n)
        continue
      }
      const def = cards.get(n.kind)
      if (!def) {
        if (regions?.owns(n) && !hidden && !regions.has(n.id)) missing.push(n)
        continue
      }
      const parent = n.layout.layer?.id && regions?.record(n.layout.layer.id)
      const anchor = parent?.anchor || n.anchor
      // Page notes have no block lookup. The renderer uses a slot only in inline mode.
      const i = anchor.type === 'page' ? null : locate(anchors, anchor)
      if (i === -1) {
        missing.push(n)
        continue
      }
      if (n.layout.collapsed && def.parked?.(n)) continue
      // Keep mounted children intact (including scroll position). A folded
      // region on first load needs no highlighter, image decode or SVG render.
      seen.add(n.id)
      if (parent?.layout.collapsed && !view.has(n.id)) continue
      const r = view.get(n.id) || mount(n, i, def)
      r.suppressed = !!parent?.layout.collapsed
      if (r.focused && (hidden || r.suppressed || n.layout.collapsed)) focus.restore(r)
      if (r.suppressed) continue
      r.i = i
      if (r.firstPaint) {
        r.n = n
        continue
      }
      if (n !== r.n || r.dirty) {
        r.dirty = false
        r.n = n
        paint(r)
      }
      if (r.relate) cap.get('relations')?.decorate(r, n)
    }
    for (const [id, r] of view) if (!seen.has(id)) detach(id)
    return missing
  }
  function clear() {
    for (const id of [...view.keys()]) {
      const r = view.get(id)
      if (records.blanks.get(id) && r.live?.canDiscard?.()) records.blanks.discard(id, false)
      detach(id)
    }
  }
  return { sync, clear, reveal, preview, temporary, empty, setFold, addFromDouble }
}
