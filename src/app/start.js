import { blockText } from '../anchors/blocks.js'
import { directoryGate } from './directory-gate.js'
import { panels } from '../surfaces/panels.js'
import { listen } from './inputs.js'
import { targets } from './targets.js'
import { recordService } from './records.js'
import { folding } from './folding.js'
import { cardSurface } from '../surfaces/cards.js'
import { contributions } from './contributions.js'
import { settingsPanel } from './settings.js'
import { notifications } from '../surfaces/notice.js'
import { displaySettings } from './display.js'
import { connectCard } from './creation.js'
import { creators } from './actions.js'
import { workbench } from './workbench.js'
import { Registry } from './registry.js'
import { article, watch } from '../sites/ysyx/site.js'
import { describe, locate, anchorService } from '../anchors/anchors.js'
import { Store } from '../data/store.js'
import { equal } from '../data/model.js'
import { el, btn, svg } from '../surfaces/dom.js'
import { layoutService } from '../surfaces/layout.js'
import theme from '../surfaces/style.css'

export async function start(modules) {
  const host = el('ysyx-margins', document.body)
  host.style.cssText =
    'position:absolute;top:0;left:0;width:0;height:0;pointer-events:none;z-index:2147483000'
  // A translating page must not rewrite the editor's live DOM.
  host.translate = false
  const ui = host.attachShadow({ mode: 'closed' })
  el('style', ui, '', theme)
  const gate = directoryGate(ui)
  await gate.first
  const links = svg(ui)
  links.setAttribute('class', 'links')
  const dock = el('div', ui, 'dock'),
    pane = el('div', ui, 'panel')
  pane.hidden = true
  ui.addEventListener('margin-error', (e) => fail(e.detail))
  const say = notifications(ui)
  const fail = (e) => say('未完成 · ' + (e?.message || e))

  el(
    'style',
    document.head,
    '',
    '[data-margin-target]{outline:2px solid #73bcaa!important;outline-offset:3px;border-radius:3px}[data-ys-mark]{outline:2px dashed #178a7e!important;outline-offset:2px;cursor:crosshair}',
  )
  let site,
    anchors = [],
    ranges,
    page = '',
    pending = '',
    missing = [],
    off = [],
    mode,
    hidden = false,
    shell,
    ready = false,
    waiting = null
  const view = new Map(),
    { cap, cards, commands, inputs, hooks, bind } = contributions()
  const registry = new Registry(modules, context)
  const store = new Store(render, onPrefs, say)
  const name = (n) => n.summary || n.kind
  const descriptor = (kind) => modules.find((m) => m.id === kind)
  const recordsApi = recordService({
    store,
    descriptor,
    currentPage: () => page,
    render,
    reveal: (id) => surface.reveal(id),
    say,
    fail,
  })
  const { data, get, trash, update, remove, change, assertPayload } = recordsApi
  function activate(id) {
    shell?.avoidControls()
    for (const r of view.values()) {
      if (r.n.id !== id && r.box.classList.contains('active'))
        r.box
          .querySelector('.card-more[aria-expanded=true]')
          ?.setAttribute('aria-expanded', 'false')
      r.box.classList.toggle('active', r.n.id === id)
    }
  }
  const busy = () => !!mode
  const layout = layoutService({
    view,
    host,
    links,
    activate,
    busy,
    say,
    patch: update,
    fail,
    regions: () => cap.get('regions'),
    workspace: () => cap.get('workspace'),
    reading: () => display.read('reading'),
    onLayout: (local, fallback) => {
      shell?.avoidControls()
      cap.get('review.local')?.(local, fallback)
    },
  })
  const edit = {
    current: () => ui.activeElement?.isContentEditable,
    finish: async () => (await cap.get('writing')?.flush()) !== false,
  }
  const setFold = folding({ get, update, finish: edit.finish, onExpand: layout.beforeExpand })
  const dialogs = panels(pane, () => shell?.clear())
  const { panel, close } = dialogs
  function setMode(dispose, undo, cancel) {
    cap.get('clearSelection')?.()
    endMode()
    close()
    activate('')
    visible()
    const obj = { dispose, undo, cancel }
    mode = obj
    host.toggleAttribute('data-picking', true)
    return () => {
      if (mode === obj) endMode()
    }
  }
  function endMode() {
    const last = mode
    mode = null
    host.removeAttribute('data-picking')
    last?.dispose()
  }
  function toggle() {
    hidden = !hidden
    shell.paint()
    layout.hide(hidden)
    close()
    render()
  }
  function visible() {
    if (hidden) toggle()
  }
  function choose(fn, message = '点选原文段落或两侧留白 ') {
    endMode()
    const prompt = el('div', ui, 'prompt', message)
    const end = setMode(() => {
      prompt.remove()
      document.querySelector('[data-ys-mark]')?.removeAttribute('data-ys-mark')
    })
    btn(prompt, '取消', end)
    mode.pick = (p) => {
      end()
      return fn(p)
    }
  }
  function rebind(n) {
    close()
    if (n.anchor.type === 'range') {
      const prompt = el('div', ui, 'prompt', '重新选中原文，然后点击 ')
      const end = setMode(() => prompt.remove())
      btn(
        prompt,
        '确认关联',
        () => {
          const a = ranges.pick()
          if (!a) return say('请先选择文字')
          end()
          change(n, { anchor: a, summary: a.exact.slice(0, 300) })
        },
        '重新关联',
        'primary',
      ).onmousedown = (e) => e.preventDefault()
      btn(prompt, '取消', end)
      return
    }
    choose((p) =>
      change(n, {
        anchor: anchors[layout.nearest(p.y)],
        layout: { ...n.layout, dx: 0, dy: 0, manual: false, compact: null, layer: null },
      }),
    )
  }
  function blockIndex(n) {
    if (n.anchor.type === 'page') return -1
    if (n.anchor.type === 'block') return locate(anchors, n.anchor)
    const node = ranges.find(n.anchor)?.startContainer
    return node ? site.blocks.findIndex((b) => b.contains(node)) : -1
  }
  const options = settingsPanel({
    panel,
    disabled: () => off,
    registry,
    appearance: () => display.open(),
    busy,
    edit,
    say,
    apply,
    fail,
    store,
    assertPayload,
    trash,
    data,
    name,
  })
  const display = displaySettings({
    ui,
    modules,
    live: registry.live,
    panel,
    options,
    invalidate: (owners) => {
      shell?.preferencesChanged(owners)
      for (const r of view.values())
        if (owners.has(r.n.kind) || (owners.has('writing') && r.def.previewOnExpand && !r.live))
          r.dirty = true
      render()
    },
  })
  const placement = targets({
    documentState: () => ({ site, page, anchors }),
    layout,
    get,
    blockIndex,
    regions: () => cap.get('regions'),
  })
  const surface = cardSurface({
    ui,
    view,
    cards,
    layout,
    cap,
    activate,
    setFold,
    finish: edit.finish,
    records: recordsApi,
    descriptor,
    name,
    panel,
    close,
    display,
    rebind,
    fail,
    enabled: (id) => registry.live.has(id),
  })
  function context(m, scope) {
    if (m.styles) {
      const style = el('style', ui, '', m.styles)
      scope.add(() => style.remove())
    }
    const ports = bind(m, scope)
    let live = true
    scope.add(() => {
      live = false
    })
    const api = {
      scope,
      display: (group) => display.read(group && m.extraDisplay?.[group] ? group : m.id),
      openDisplay: () => display.open(m.id),
      setDisplay: (values) => display.set(m.id, values),
      ui,
      panel,
      close,
      say,
      enabled: (id) => registry.live.has(id),
      blocks: () => site?.blocks || [],
      active: () => page === location.pathname && !!site,
      ...ports,
      ...placement,
      card: (def) =>
        ports.card(
          connectCard(def, {
            input: ports.input,
            fail,
            locationKey: () => location.pathname,
            current: () => live && api.active(),
            place: api.place,
            placeFromDouble: (p, width) =>
              api.place(
                {
                  ...p,
                  independent: m.id === 'text' && display.read('writing').doubleAnchor !== 'block',
                },
                width,
              ),
            add: api.add,
            addFromDouble: (payload, where, asset) =>
              surface.addFromDouble(def, api.add, payload, where, asset),
          }),
        ),
      visible,
      hidden: () => hidden,
      busy,
      mode: setMode,
      choose,
      block: (n) => site?.blocks[blockIndex(n)] || null,
      point: layout.point,
      relayout: layout.schedule,
      articleBounds: layout.bounds,
      finishEdit: edit.finish,
      setFold: surface.setFold,
      onDismiss: dialogs.onDismiss,
      guardPanel: dialogs.guard,
      link: rebind,
      describe: name,
      surface: (id) => view.get(id)?.box,
      anchorFor: (range) => ranges?.fromRange(range),
      selection: () => ranges?.pick(),
      range: (a) => ranges?.find(a),
      data,
      snapshot: async () => {
        await store.load()
        return data()
      },
      journalEntry: (n) => {
        const def = descriptor(n.kind)
        if (def?.journal && n.schemaVersion === 1) return def.journal(n, display.read, descriptor)
        return { text: typeof n.payload?.text === 'string' ? n.payload.text : n.summary }
      },
      missing: () => missing,
      get,
      jump,
      asset: (k) => store.asset(k),
      remove,
      restore: trash.restore,
      trash: (n, label) => trash.remove(n, label),
      update,
      creators: () => creators(cards),
      add: (payload, where, asset, provisional = false) => {
        // Don't open a hidden editor when the reader has closed both lanes.
        if (cards.has(m.id) && where.layout && !where.layout.layer)
          cap.get('workspace')?.target(where.layout.side)
        return recordsApi.add(
          m,
          payload,
          where.layout?.layer?.id ? (cap.get('regions')?.prepare(where, m.id) ?? where) : where,
          asset,
          provisional,
        )
      },
      labelFor: (kind) => descriptor(kind)?.label || kind,
    }
    return api
  }
  function render() {
    if (!ready || !site) return
    missing = surface.sync([...data(), ...recordsApi.blanks.visible()], {
      hidden,
      page,
      anchors,
      ranges,
    })
    for (const f of hooks)
      try {
        f()
      } catch (e) {
        fail(e)
      }
    shell?.update()
    requestAnimationFrame(() => shell?.update())
    dialogs.refresh()
    layout.layout()
    if (pending && get(pending)) {
      const id = pending
      pending = ''
      setTimeout(() => jump(id), 140)
    }
  }
  function jump(id) {
    const n = get(id)
    if (!n) return
    if (n.page !== page) {
      location.assign(n.page + '#ysyx-note-' + id)
      return
    }
    visible()
    close()
    if (!registry.live.has(n.kind) || n.schemaVersion !== 1)
      return say('该模块未启用或版本不匹配，数据已保留')
    if (missing.includes(n)) {
      rebind(n)
      return
    }
    if (n.anchor.type === 'range') {
      const range = ranges.find(n.anchor)
      if (range) {
        cap.get('flashRange')?.(range)
        window.scrollBy({
          top: range.getBoundingClientRect().top - innerHeight * 0.38,
          behavior: 'smooth',
        })
      }
      return
    }
    const regions = cap.get('regions')
    if (regions?.jump(id, true)) return
    const parent = n.layout.layer?.id && regions?.record(n.layout.layer.id)
    if (parent?.layout.collapsed) {
      setFold(parent.id, false)
        .then((ok) => {
          if (ok && !get(parent.id)?.layout.collapsed) requestAnimationFrame(() => jump(id))
        })
        .catch(fail)
      return
    }
    if (n.layout.collapsed && cards.get(n.kind)?.parked?.(n)) {
      setFold(id, false)
        .then((ok) => {
          if (ok && view.has(id)) jump(id)
        })
        .catch(fail)
      return
    }
    const r = view.get(id)
    if (!r) return
    const show = () => {
      if (!r.box.isConnected) return
      surface.temporary.show(r)
      if (
        r.n.layout.collapsed &&
        (r.marksOnly || (n.anchor.type === 'page' && r.def.previewOnExpand))
      )
        surface.preview.show(r).catch(fail)
      activate(id)
      r.box.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
      r.box.classList.add('focus')
      setTimeout(() => r.box.classList.remove('focus'), 1600)
    }
    const workspace = cap.get('workspace')
    if (!n.layout.layer && workspace?.bounds()) {
      Promise.resolve(workspace.reveal(n.layout.side))
        .then(() => requestAnimationFrame(show))
        .catch(fail)
    } else show()
  }
  function repair() {
    const p = panel('待定位 · 请选择正确原文')
    for (const n of missing) {
      const d = el('div', p, 'item')
      el('small', d, '', n.anchor.exact || n.anchor.q)
      btn(d, name(n).slice(0, 30), () => rebind(n))
      btn(d, '删除', () => {
        remove(n)
        close()
      })
    }
  }
  shell = workbench({
    ui,
    dock,
    pane,
    commands,
    cards,
    layout,
    editor: edit,
    site: () => site,
    hidden: () => hidden,
    busy,
    show: visible,
    close,
    panel,
    choose,
    appearance: () => display.open(),
    options,
    toggle,
    travel,
    missing: () => missing,
    repair,
    canUndo: () => !!store.undo.length,
    canRedo: () => !!store.redo.length,
    selectionTarget: () =>
      cap.get('relations')?.useSelection() ? cap.get('selectionTarget')?.() : null,
    clearSelection: () => cap.get('clearSelection')?.(),
  })
  async function travel(back) {
    if (mode?.undo) return mode.undo(back)
    if (!(await edit.finish())) return
    await store.travel(back)
    shell.update()
  }
  function apply(next) {
    close()
    endMode()
    off = next
    waiting = null
    surface.clear()
    registry.run(next)
    inputs.sort((a, b) => b.priority - a.priority)
    shell.paint()
    render()
  }
  async function onPrefs(next) {
    if (!ready) return
    if (equal(off, next)) {
      waiting = null
      return
    }
    if (mode || dialogs.guarded() || edit.current() || cap.get('writing')?.dirty()) {
      waiting = next
      return say('另一页修改了模块，结束操作后同步')
    }
    apply(next)
  }
  const pointer = listen({
    ui,
    pane,
    dock,
    layout,
    inputs,
    edit,
    dialogs,
    preview: surface.preview,
    empty: surface.empty,
    temporary: surface.temporary,
    activate,
    fail,
    state: {
      site: () => (gate.paused() ? null : site),
      hidden: () => hidden || gate.paused(),
      mode: () => mode,
      endMode,
      applyPending,
    },
    history: { travel, canTravel: (back) => (back ? store.undo : store.redo).length },
    pasteTargets: () => ({
      panel: cap.get('relations')?.point(),
      selection: cap.get('selectionTarget')?.(),
      menu: shell.pastePoint(),
    }),
  })
  function applyPending() {
    if (waiting)
      setTimeout(() => {
        if (
          waiting &&
          !mode &&
          !dialogs.guarded() &&
          !edit.current() &&
          !cap.get('writing')?.dirty()
        )
          apply(waiting)
      }, 50)
  }
  async function scan() {
    const next = article()
    if (!next) {
      shell.clear()
      cap.get('regions')?.sync([])
      cap.get('workspace')?.hide()
      site = null
      dock.hidden = true
      for (const r of view.values()) r.box.hidden = true
      links.replaceChildren()
      return
    }
    if (page !== location.pathname || site?.group !== next.group) {
      if (!(await edit.finish())) return
      endMode()
      close()
      surface.clear()
      if (page !== location.pathname) {
        store.undo = []
        store.redo = []
        pointer.reset()
        pending = location.hash.startsWith('#ysyx-note-') ? location.hash.slice(11) : ''
      }
    }
    page = location.pathname
    site = next
    dock.hidden = false
    const texts = site.blocks.map(blockText)
    anchors = describe(site.blocks, texts)
    ranges = anchorService(site.blocks, anchors, texts)
    layout.set(site, anchors)
    render()
  }
  try {
    await display.start()
    const pref = await store.start()
    ready = true
    apply(pref)
    await scan()
    watch(scan, () => site)
    gate.onResume(async () => {
      try {
        if (await edit.finish()) {
          await onPrefs(await store.load())
          render()
          say('目录已就绪，可以继续记录')
        }
      } catch (e) {
        fail(e)
      }
    })
    window.addEventListener('pageshow', async (e) => {
      if (e.persisted) {
        await display.reload()
        await onPrefs(await store.load())
        render()
      }
    })
  } catch (e) {
    fail(e)
  }
}
