// A reading position belongs to one deliberate opening in this tab. It must
// never be restored on reload, remote edits, undo, or an index jump.
export function paperReturn(c) {
  const opened = new Map()
  const auto = () => c.display().afterExpand !== 'keep'
  const say = (err) => c.say(err.message || '留白暂时无法收起')
  let gesture = 0
  function interrupt() {
    gesture++
    for (const state of opened.values()) stopFollowing(state)
  }
  function stopFollowing(state) {
    state.observer?.disconnect()
    state.observer = null
    if (state.reveal) window.visualViewport?.removeEventListener('resize', state.reveal)
    state.reveal = null
  }
  function forget(id) {
    const state = opened.get(id)
    if (!state) return
    stopFollowing(state)
    state.version++
    state.pin.hidden = true
    opened.delete(id)
  }
  function open(id, view, writer, pin, read) {
    if (c.busy()) return false
    const previous = opened.get(id)
    if (previous && !previous.expanded) return previous.ready
    forget(id)
    const intent = gesture
    const state = {
      pin,
      view,
      top: view.readingTop(),
      version: 0,
      ready: null,
      expanded: false,
      pinned: !auto(),
    }
    opened.set(id, state)
    state.ready = c
      .setFold(id, false)
      .then((ok) => {
        if (opened.get(id) !== state) return false
        if (!ok || c.get(id)?.layout.collapsed || !view.frame.isConnected) {
          forget(id)
          return false
        }
        state.expanded = true
        pin.hidden = state.pinned || !auto()
        // A click during an asynchronous open takes precedence over moving the caret.
        if (
          intent !== gesture ||
          read ||
          !c.active() ||
          c.busy() ||
          c.display().expandFocus === 'read' ||
          view.sheet.hidden ||
          !writer.resume
        )
          return true
        const reveal = writer.resume()
        if (!reveal) return true
        // Late images, a growing canvas, or the on-screen keyboard can move the
        // last line. Follow its geometry only until the user's next interaction.
        state.reveal = () => {
          if (intent === gesture && opened.get(id) === state && c.active()) reveal()
        }
        state.observer = new ResizeObserver(state.reveal)
        state.observer.observe(view.frame)
        window.visualViewport?.addEventListener('resize', state.reveal)
        requestAnimationFrame(state.reveal)
        return true
      })
      .catch((err) => {
        if (opened.get(id) === state) forget(id)
        say(err)
        return false
      })
    return state.ready
  }
  async function fold(id, view, manual, restore = true) {
    if (c.busy()) return
    const state = opened.get(id)
    const intent = gesture
    if (state) {
      if (!manual && (state.pinned || !auto())) return
      const ticket = ++state.version
      const current = () =>
        ticket === state.version &&
        opened.get(id) === state &&
        !c.busy() &&
        (manual || (!state.pinned && auto()))
      if (!(await state.ready) || !current() || !(await c.finishEdit()) || !current()) return
    }
    const note = c.get(id)
    if (!note || note.deletedAt || note.layout.collapsed) {
      forget(id)
      return
    }
    if (!(await c.setFold(id, true))) return
    if (opened.get(id) === state) forget(id)
    if (!restore) return
    const back = state && c.display().collapseView !== 'heading'
    function settle() {
      if (
        intent !== gesture ||
        !c.active() ||
        !view.frame.isConnected ||
        !c.get(id)?.layout.collapsed ||
        c.busy()
      )
        return
      if (back) view.restoreReading(state.top)
      else view.scrollToHeading()
    }
    // The spacer and browser scroll anchoring can settle on different frames.
    settle()
    requestAnimationFrame(() => {
      settle()
      requestAnimationFrame(settle)
    })
  }
  function inside(target) {
    const frame = target?.closest('.paper,.paper-follow')
    if (frame) return frame.dataset.id
    const card = target?.closest('.card')
    if (card) return c.get(card.dataset.id)?.layout?.layer?.id || ''
    return null
  }
  function interact(e) {
    const id = inside(e.target)
    if (opened.has(id)) opened.get(id).version++
  }
  function outside(id, restore = false) {
    if (c.busy() || !auto()) return
    for (const [other, state] of opened)
      if (other !== id && !state.pinned) fold(other, state.view, false, restore).catch(say)
  }
  for (const event of ['pointerdown', 'keydown', 'wheel', 'touchmove'])
    c.scope.on(document, event, interrupt, true)
  c.scope.on(c.ui, 'pointerdown', interact, true)
  c.scope.on(c.ui, 'keydown', interact, true)
  c.scope.on(
    c.ui,
    'click',
    (e) => {
      const id = inside(e.target)
      if (id !== null) outside(id)
    },
    true,
  )
  c.scope.on(
    document,
    'click',
    (e) => {
      if (!opened.size || e.target === c.ui.host || e.button !== 0 || c.busy()) return
      const within = [...opened.entries()].find(([, { view }]) => {
        const rect = view.frame.getBoundingClientRect()
        return (
          rect.left <= e.clientX &&
          e.clientX <= rect.right &&
          rect.top <= e.clientY &&
          e.clientY <= rect.bottom
        )
      })
      const navigation = e.target.closest('a,button,input,textarea,select,[contenteditable]')
      outside(within?.[0], !within && !navigation)
    },
    true,
  )
  c.refresh(() => {
    for (const [id, state] of opened) {
      if (!state.pin.isConnected || (state.expanded && c.get(id)?.layout.collapsed)) forget(id)
      else if (!auto()) {
        state.pinned = true
        state.pin.hidden = true
      }
    }
  })
  c.scope.add(() => {
    interrupt()
    for (const id of opened.keys()) forget(id)
  })
  function bind(id, view, writer) {
    let pin
    return {
      attach(button) {
        pin = button
        pin.hidden = true
      },
      open: (read = false) => open(id, view, writer, pin, read),
      fold: () => fold(id, view, true),
      keep() {
        const state = opened.get(id)
        if (state) {
          state.pinned = true
          state.version++
          state.pin.hidden = true
        }
      },
    }
  }
  return { bind, forget }
}
