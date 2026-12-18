import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'
import { btn, clamp, el } from '../../surfaces/dom.js'
import { DB } from '../../data/model.js'

// The viewport can get smaller after a manual resize. Only a gesture writes
// the preferred size, so a narrow tab cannot replace the user's desktop size.
export function windowFrame(box, range, kind, pin = () => {}) {
  const key = DB + 'window:' + kind
  const edit = kind === 'definition'
  const reference = range && {
    contextElement: range.startContainer?.parentElement || range,
    getBoundingClientRect: () => range.getBoundingClientRect(),
  }
  const original = box.style.cssText
  const handle = el('button', box, 'recall-size')
  handle.type = 'button'
  handle.title = '拖动调整大小，双击恢复自动尺寸。方向键调整，Home 恢复'
  handle.setAttribute('aria-label', '调整窗口大小')
  handle.onclick = (e) => e.stopPropagation()
  handle.style.cssText =
    'position:fixed;z-index:5;width:19px;height:19px;padding:0;margin:0;touch-action:none;border-radius:5px;border:none;cursor:nwse-resize;background:linear-gradient(135deg,transparent 45%,#779b93 46% 52%,transparent 53% 61%,#779b93 62% 68%,transparent 69%);'
  let size,
    drag,
    bottom = false,
    stop,
    closed = false,
    changed = false,
    seq = 0
  const bounds = () => {
    const vp = window.visualViewport
    const left = (vp?.offsetLeft || 0) + 8,
      top = (vp?.offsetTop || 0) + 8
    const w = Math.min(document.documentElement.clientWidth, vp?.width || innerWidth) - 16
    const h = (vp?.height || innerHeight) - 16
    const dock = box.getRootNode().querySelector('.dock')?.getBoundingClientRect()
    const room =
      bottom && dock?.height && dock.top > top + 200 ? Math.min(h, dock.top - top - 10) : h
    return { left, top, w: Math.max(1, w), h: Math.max(1, room) }
  }
  const constrain = (width, height, b = bounds()) => ({
    width: Math.min(b.w, Math.max(edit ? 266 : 224, Math.round(width))),
    height: Math.min(b.h, Math.max(edit ? 184 : 112, Math.round(height))),
  })
  function place(x, y, b) {
    const w = box.offsetWidth,
      h = box.offsetHeight
    x = clamp(x, b.left, b.left + b.w - w)
    y = clamp(y, b.top, b.top + b.h - h)
    Object.assign(box.style, { left: x + 'px', top: y + 'px', bottom: 'auto', right: 'auto' })
    Object.assign(handle.style, {
      left: (bottom ? x + 2 : x + w - 21) + 'px',
      top: (bottom ? y + 2 : y + h - 21) + 'px',
      transform: bottom ? 'rotate(180deg)' : 'none',
    })
  }
  function fit() {
    if (closed || box.hidden) return
    const ticket = ++seq
    const b = bounds()
    const preferred = size && constrain(size.width, size.height, b)
    const w = preferred?.width ?? Math.min(edit ? 535 : 330, b.w)
    const h = preferred?.height
    Object.assign(box.style, {
      width: w + 'px',
      maxWidth: b.w + 'px',
      height: h ? h + 'px' : '',
      maxHeight:
        (h || Math.min(b.h, edit ? innerHeight * 0.85 : Math.min(390, innerHeight * 0.55))) + 'px',
    })
    if (bottom || !reference || !(range.startContainer || range).isConnected) {
      place(b.left + b.w - w - 8, b.top + b.h - box.offsetHeight, b)
      return
    }
    if (drag) {
      place(drag.left, drag.top, b)
      return
    }
    computePosition(reference, box, {
      strategy: 'fixed',
      placement: 'bottom-start',
      middleware: [
        offset(8),
        flip({
          padding: 8,
          fallbackPlacements: ['top-start', 'right-start', 'left-start'],
          flipAlignment: false,
        }),
        shift({ padding: 8, crossAxis: true }),
      ],
    }).then(({ x, y }) => {
      if (ticket === seq && !closed) place(x, y, b)
    })
  }
  function mode(fixed) {
    bottom = fixed || !reference
    stop?.()
    stop = autoUpdate(reference || document.documentElement, box, fit, {
      layoutShift: !!reference && !bottom,
    })
  }
  function save() {
    changed = true
    chrome.storage.local.set({ [key]: size || null }).catch(() => {
      box
        .getRootNode()
        .dispatchEvent(new CustomEvent('margin-error', { detail: Error('窗口大小保存失败') }))
    })
  }
  function reset() {
    size = null
    fit()
    save()
  }
  handle.ondblclick = reset
  handle.onpointerdown = (e) => {
    if (e.button !== 0 || drag) return
    e.preventDefault()
    pin()
    const r = box.getBoundingClientRect()
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
      previous: size,
    }
    handle.setPointerCapture(e.pointerId)
  }
  handle.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return
    const sign = bottom ? -1 : 1
    size = constrain(
      drag.width + sign * (e.clientX - drag.x),
      drag.height + sign * (e.clientY - drag.y),
    )
    fit()
  }
  handle.onlostpointercapture = (e) => {
    if (e.pointerId !== drag?.id) return
    if (size !== drag.previous) save()
    drag = null
    fit()
  }
  handle.onpointercancel = (e) => {
    if (e.pointerId !== drag?.id) return
    size = drag.previous
    drag = null
    fit()
  }
  handle.onkeydown = (e) => {
    if (e.key === 'Home') {
      e.preventDefault()
      reset()
      return
    }
    const step = {
      ArrowLeft: [-16, 0],
      ArrowRight: [16, 0],
      ArrowUp: [0, -16],
      ArrowDown: [0, 16],
    }[e.key]
    if (!step) return
    e.preventDefault()
    pin()
    size = constrain(box.offsetWidth + step[0], box.offsetHeight + step[1])
    fit()
    save()
  }
  chrome.storage.local
    .get([key])
    .then((db) => {
      const value = db[key]
      if (
        !closed &&
        !changed &&
        !drag &&
        Number.isFinite(value?.width) &&
        Number.isFinite(value?.height)
      ) {
        size = value
        fit()
      }
    })
    .catch(() => {})
  return {
    fit,
    mode,
    dispose() {
      closed = true
      stop?.()
      handle.remove()
      box.style.cssText = original
    },
  }
}

// A new draft can be queued behind an asynchronous save in the same pane.
// Only the visible owner may position it or restore its geometry.
export function definitionWindow(c, area, range) {
  const root = area.closest('.panel-page')
  const pane = root.parentElement
  const header = root.querySelector('.row')
  let frame
  const toggle = btn(
    header,
    '',
    async () => {
      await c.setDisplay({ position: c.display().position === 'bottom' ? 'follow' : 'bottom' })
      if (root.isConnected) update()
    },
    '切换位置，并记住下次打开方式',
    'recall-position',
  )
  header.insertBefore(toggle, header.children[1])
  function update() {
    const bottom = c.display().position === 'bottom'
    toggle.textContent = bottom ? '跟随选词' : '固定到底部'
    toggle.hidden = !range
    frame?.mode(bottom)
  }
  function mount() {
    if (root.hidden || frame) return
    pane.classList.add('definition-window')
    pane.scrollTop = 0
    frame = windowFrame(pane, range, 'definition')
    update()
  }
  const observer = new MutationObserver(mount)
  observer.observe(root, { attributes: true, attributeFilter: ['hidden'] })
  mount()
  c.onDismiss(() => {
    observer.disconnect()
    if (!frame) return
    frame.dispose()
    pane.classList.remove('definition-window')
    pane.scrollTop = 0
  })
}
