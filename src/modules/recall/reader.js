import { blockSnapshot } from '../../anchors/blocks.js'
import { markLocal } from './local.js'
import { containsPoint } from '../../surfaces/hit.js'
import { rule, validMark } from '../../data/mark-style.js'
import { timeline } from './timeline.js'
import { matcher, term, key as normalize } from './terms.js'
import { windowFrame } from './window.js'
import { el, btn } from '../../surfaces/dom.js'
const LOCAL = 'margin-recall-local'
const NAME = 'margin-recall-term',
  WORD = 'margin-recall-word'
const skip =
  'script,style,pre,textarea,button,input,select,svg,math,template,noscript,[contenteditable]:not([contenteditable=false]),[hidden],[aria-hidden=true],ysyx-space,ysyx-margins,margin-review'
const container =
  'p,li,td,th,div,section,main,article,h1,h2,h3,h4,h5,h6,blockquote,dd,dt,figcaption,a'
const css = `
.recall-pop .recall-add{display:flex;gap:9px;align-items:center;margin-top:3px}
.recall-pop .recall-add .recall-new{background:#146957;color:white;font-weight:600}
.recall-pop .recall-meta{font-size:11px;color:#526c65}
.recall-pop details{margin:5px 0;color:#53756c;font-size:11px}
.recall-pop summary{cursor:pointer;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
.recall-pop .recall-code summary{background:#203840;border-radius:5px;color:#eaf5f3;font:12px/1.6 monospace;padding:5px 7px}
.recall-pop pre{overflow:auto;max-height:130px;font:12px/1.5 monospace;background:#f0f5f3;padding:6px;color:#24423b}
.recall-pop .recall-quote small{font-size:11px;white-space:pre-wrap}
@media(pointer:coarse){.recall-pop button,.recall-pop summary{min-height:32px}}
.recall-pop{position:fixed;pointer-events:auto;background:#fffefa;border:1px solid #c1dad2;box-shadow:0 6px 24px #163b3326;border-radius:12px;z-index:60;width:min(330px,94vw);max-height:min(390px,55vh);overflow:auto;overscroll-behavior:contain;padding:11px 14px;font:14px/1.6 system-ui,sans-serif;color:#173e37;overflow-wrap:anywhere;text-align:left;box-sizing:border-box}
.recall-pop[hidden]{display:none!important}
.recall-pop header{display:flex;gap:6px;align-items:center}
.recall-pop strong{flex:1;font-weight:650;font-size:16px}
.recall-pop small{display:block;color:#65817b;font-size:12px}
.recall-pop section{padding:9px 0 3px;border-top:1px solid #d6e5df;margin-top:5px}
.recall-pop p{margin:4px 0;white-space:pre-wrap}
.recall-pop button,.recall-pop a{display:inline-block;border:none;font:12px/1.5 system-ui,sans-serif;color:#136859;cursor:pointer;border-radius:6px;background:#e9f5ef;padding:4px 8px;margin:3px 5px 0 0;text-decoration:none}
.recall-pop header button{font-size:16px}
`
export function reader(
  ui,
  {
    blocked = (event) => /** @type {boolean} */ (false),
    actions = null,
    preview = null,
    jump = null,
    speak = null,
    hover = true,
    add = null,

    settings = () => ({}),
    wordStyle = () => null,
  } = {},
) {
  const controller = new AbortController(),
    signal = controller.signal
  const style = el('style', document.head)
  const skin = el('style', ui, '', css)
  const pop = el('div', ui, 'recall-pop')
  pop.hidden = true
  pop.setAttribute('role', 'dialog')
  pop.setAttribute('aria-label', '跨页回看')
  let byNode = new WeakMap(),
    groups = new Map(),
    timer,
    leaveTimer,
    active,
    frame,
    pressedLocal = false,
    pinned = false
  function hide() {
    clearTimeout(timer)
    clearTimeout(leaveTimer)
    frame?.dispose()
    frame = null
    active = null
    pinned = false
    pop.hidden = true
    pop.replaceChildren()
  }
  function reset() {
    hide()
    byNode = new WeakMap()
    groups = new Map()
    CSS.highlights?.delete(LOCAL)
    CSS.highlights?.delete(NAME)
    CSS.highlights?.delete(WORD)
  }
  // Retain text offsets per unchanged lecture block. A new title only
  // invalidates blocks containing that literal (including overlapping keys).
  // Untracked external pages always rebuild, as their DOM can change freely.
  let cached = new WeakMap(),
    previousKeys = new Set()
  function segments(root, budget) {
    const parts = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    let group,
      part,
      used = 0
    for (let node = walker.nextNode(); node && used < budget; node = walker.nextNode()) {
      if (!node.length) continue
      const parent = node.parentElement
      if (parent.closest(skip) || node.length + used > budget) {
        part = null
        continue
      }
      const block = parent.closest(container)
      if (!part || block !== group) {
        group = block
        part = { chunks: [], all: '' }
        parts.push(part)
      }
      const start = part.all.length
      part.chunks.push({ node, start, end: start + node.length })
      part.all += node.data
      used += node.length
    }
    return { parts, used }
  }
  function scan(roots, terms, local = new Map()) {
    const regular =
      rule(settings()) || 'text-decoration:underline dotted #38897990;text-decoration-thickness:1px'
    const special = wordStyle()
    style.textContent =
      '::highlight(' +
      NAME +
      '){' +
      regular +
      '}::highlight(' +
      WORD +
      '){' +
      (rule(special) || regular) +
      '}::highlight(' +
      LOCAL +
      '){text-decoration:underline dashed #368b7d;text-decoration-thickness:1px}'
    reset()
    groups = terms
    if ((!groups.size && !local.size) || !CSS.highlights || !window.Highlight) return 0
    const keys = new Set(groups.keys())
    const delta = [
      ...[...keys].filter((k) => !previousKeys.has(k)),
      ...[...previousKeys].filter((k) => !keys.has(k)),
    ]
    previousKeys = keys
    const previous = cached
    cached = new WeakMap()
    const lines = new Highlight(),
      words = new Highlight()
    let scanned = 0,
      find
    if (keys.size)
      for (const root of roots) {
        if (!root?.isConnected || root.closest(skip)) continue
        const snapshot = blockSnapshot(root)
        const budget = 1000000 - scanned
        let cachedBlock = snapshot && previous.get(snapshot)
        if (!cachedBlock || cachedBlock.used > budget) cachedBlock = segments(root, budget)
        if (snapshot && budget >= snapshot.text.length) cached.set(snapshot, cachedBlock)
        scanned += cachedBlock.used
        for (const part of cachedBlock.parts) {
          const { chunks, all } = part
          if (
            !part.matches ||
            delta.length > 24 ||
            delta.some((k) => part.normalized.includes(k))
          ) {
            part.normalized ??= normalize(all)
            find ??= matcher(groups)
            part.matches = find(all).slice(0, 3500)
          }
          let lo = 0
          for (const m of part.matches) {
            if (lines.size + words.size >= 3500) break
            while (chunks[lo].end <= m.start) lo++
            let hi = lo
            while (chunks[hi].end < m.end) hi++
            const r = document.createRange()
            r.setStart(chunks[lo].node, m.start - chunks[lo].start)
            r.setEnd(chunks[hi].node, m.end - chunks[hi].start)
            if (validMark(special) && groups.get(m.key).every((n) => n.kind === 'vocabulary'))
              words.add(r)
            else lines.add(r)
            const hit = { range: r, key: m.key }
            for (let i = lo; i <= hi; i++) {
              const node = chunks[i].node
              if (!byNode.has(node)) byNode.set(node, [])
              byNode.get(node).push(hit)
            }
          }
          if (lines.size + words.size >= 3500) break
        }
        if (lines.size + words.size >= 3500 || scanned >= 1000000) break
      }
    const extra = new Highlight()
    for (const [i, notes] of local)
      markLocal(roots[i], notes, byNode, groups, extra, skip.replace('pre,', ''))
    if (extra.size) CSS.highlights.set(LOCAL, extra)
    if (lines.size) CSS.highlights.set(NAME, lines)
    if (words.size) CSS.highlights.set(WORD, words)
    return lines.size + words.size + extra.size
  }
  function at(e, explicit = false) {
    if (!e.isTrusted || e.target === ui.host || !window.getSelection()?.isCollapsed) return
    const pt = document.caretRangeFromPoint(e.clientX, e.clientY)
    if (!pt) return
    const bucket = byNode.get(pt.startContainer)
    if (!bucket || (!explicit && blocked(e))) return
    return bucket.find((x) => containsPoint(x.range, e))
  }
  function show(hit, lock) {
    const entries = [...(groups.get(hit.key) || []), ...(hit.extra || [])]
    if (!entries?.length || !hit.range.startContainer.isConnected) return
    hide()
    active = hit
    pinned = lock
    const head = el('header', pop)
    el('strong', head, '', entries[0].word)
    if (speak && entries.some((n) => n.kind === 'vocabulary'))
      btn(head, '▶', () => speak(entries.find((n) => n.kind === 'vocabulary').word), '朗读单词')
    btn(head, '×', hide, '关闭')
    timeline(pop, entries, settings(), {
      preview,
      jump,
      actions,
      add: hit.key && term(hit.range.toString()) ? add : null,
      hide,
      range: hit.range,
      fit,
    })
    pop.scrollTop = 0
    pop.hidden = false
    frame = windowFrame(pop, hit.range, 'preview', () => {
      pinned = true
      clearTimeout(leaveTimer)
    })
    frame.mode(false)
    function fit() {
      if (active === hit) frame?.fit()
    }
  }
  function listen(target, name, fn, capture = false) {
    target.addEventListener(name, fn, { capture, signal })
  }
  listen(
    document,
    'click',
    (e) => {
      if (e.target === ui.host) return
      if (e.target.closest?.('a,button,[contenteditable]')) return hide()
      const hit = at(e)
      // Saving a temporary editor can create a paragraph underline between
      // pointerdown and click. That very click should not reopen the note.
      if (!hit || (!hit.key && !pressedLocal) || (hit === active && pinned)) return hide()
      show(hit, true)
    },
    true,
  )
  if (hover)
    listen(
      document,
      'pointermove',
      (e) => {
        if (settings().open === 'click' || pinned || e.pointerType === 'touch' || e.buttons) return
        if (e.target === ui.host && (pop.matches(':hover') || e.composedPath().includes(pop)))
          return
        clearTimeout(timer)
        clearTimeout(leaveTimer)
        const hit = at(e)
        if (hit && hit === active) return
        if (active && !hit) leaveTimer = setTimeout(hide, 260)
        if (hit)
          timer = setTimeout(() => {
            if (!blocked(e) && window.getSelection()?.isCollapsed) show(hit, false)
          }, 330)
      },
      true,
    )
  listen(pop, 'pointerenter', () => {
    clearTimeout(leaveTimer)
    clearTimeout(timer)
  })
  listen(pop, 'pointerleave', () => {
    if (!pinned) leaveTimer = setTimeout(hide, 260)
  })
  listen(
    ui,
    'pointerdown',
    (e) => {
      if (!pop.contains(e.target)) hide()
    },
    true,
  )
  listen(
    document,
    'pointerdown',
    (e) => {
      if (e.target !== ui.host) {
        pressedLocal = !!at(e, true)?.extra
        clearTimeout(timer)
        if (!pinned) hide()
      }
    },
    true,
  )
  listen(
    window,
    'scroll',
    (e) => {
      if (e.target !== ui.host && !pop.contains(e.target instanceof Node ? e.target : null)) hide()
    },
    true,
  )
  listen(window, 'resize', () => frame?.fit())
  listen(document, 'selectionchange', () => {
    if (!window.getSelection()?.isCollapsed) hide()
  })
  listen(document, 'keydown', (e) => {
    if (e.key === 'Escape') hide()
  })
  return {
    scan,
    direct(e, ids) {
      const hit = at(e, true)
      return (
        !!hit &&
        (!!hit.extra ||
          groups
            .get(hit.key)
            ?.some((n) => ids.has(n.id) || n.codes?.some((code) => ids.has(code.id))))
      )
    },
    choice: (e) => {
      const hit = at(e, true)
      return hit ? { label: '回看释义', run: () => show(hit, true) } : null
    },
    has: (key) => groups.has(key),
    lookup: (key, range) => {
      if (range && groups.has(key)) show({ key, range }, true)
    },
    reset,
    dispose() {
      controller.abort()
      reset()
      style.remove()
      skin.remove()
      pop.remove()
    },
  }
}
