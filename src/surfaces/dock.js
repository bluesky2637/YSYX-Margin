import { dockHome, dockOffset, overlaps } from './clearance.js'

// A single list of editor controls is shared by the bottom dock and the
// floating toolbar of a long paper. Do not include text, spacers or hidden rows.
const actions = [
  '.paper-bar',
  '.paper-tail button',
  '.paper-tail .write-status',
  '.margin-write-tail',
  '.margin-write-tools',
  '.write-code-head',
  '.write-image-tools',
  '.write-image [data-resize-handle]',
  '.card.active:not(.folded) .card-foot',
].join(',')

function* controls(root) {
  for (const el of root.querySelectorAll(actions)) {
    const box = el.getBoundingClientRect()
    if (box.width && box.height) yield box
  }
}

export function coversControls(root, bar) {
  for (const box of controls(root)) if (overlaps(box, bar, 3)) return true
  // When the footer is in reach, a second toolbar over the code or image
  // would block the first visible lines without adding a way to close it.
  if (root.getBoundingClientRect().bottom <= innerHeight) {
    for (const el of root.querySelectorAll('.write-code,.write-image,.tableWrapper'))
      if (overlaps(el.getBoundingClientRect(), bar)) return true
    // A full-width paragraph box doesn't mean text fills it. Check the actual
    // text fragments under the sticky row, without measuring the whole note.
    const ui = root.getRootNode()
    const range = document.createRange()
    const seen = new Set()
    for (let y = bar.top + 2; y < bar.bottom; y += 12) {
      for (const el of ui.elementsFromPoint(bar.left + 3, y)) {
        if (
          seen.has(el) ||
          !root.contains(el) ||
          !el.matches('.write-body :is(p,h1,h2,h3,h4,h5,h6)')
        )
          continue
        seen.add(el)
        range.selectNodeContents(el)
        for (const fragment of range.getClientRects()) if (overlaps(fragment, bar)) return true
      }
    }
  }
  return false
}

export function keepDockClear(ui, dock) {
  let frame
  function position() {
    frame = 0
    const home = dockHome(dock)
    if (!home) return
    const boxes = [],
      editors = [],
      footers = []
    // Skip off-screen notes before measuring individual controls.
    for (const note of ui.querySelectorAll('.paper,.card:not([hidden])')) {
      const area = note.getBoundingClientRect()
      if (!area.width || area.bottom < 0 || area.top > home.bottom + 8) continue
      for (const box of controls(note))
        if (box.bottom > 0 && box.top < home.bottom + 8) boxes.push(box)
      // Keep the line above the footer free if the dock has to move upwards.
      const editor = note.querySelector('.write-body')
      if (editor) editors.push(editor.getBoundingClientRect())
      const footer = note.querySelector('.paper-tail')?.getBoundingClientRect()
      if (footer?.height && overlaps(footer, home, 8)) footers.push(footer)
      const last = editor?.lastElementChild?.getBoundingClientRect()
      if (last?.width && last.bottom > 0)
        boxes.push({
          left: last.left,
          right: last.right,
          top: Math.max(last.top, last.bottom - 32),
          bottom: last.bottom,
        })
    }
    const selection = ui.getSelection?.()
    if (selection?.isCollapsed && selection.rangeCount && ui.activeElement?.isContentEditable) {
      const caret = selection.getRangeAt(0).getClientRects()[0]
      if (caret?.height) boxes.push(caret)
    }
    const { x, y } = dockOffset(home, boxes)
    const placed = {
      left: home.left + x,
      right: home.right + x,
      top: home.top + y,
      bottom: home.bottom + y,
    }
    const more = dock.querySelector('.more')
    // On a phone there may be no place to shift the full row without covering
    // text. Use the existing command menu and keep the full layout measurable.
    const compact =
      !!more &&
      (boxes.some((r) => overlaps(r, placed)) ||
        (!!(x || y) && editors.some((r) => overlaps(r, placed))))
    dock.classList.toggle('dock-small', compact)
    dock.style.translate = !compact && (x || y) ? x + 'px ' + y + 'px' : ''
    if (compact) {
      const left = home.left + dock.clientLeft + more.offsetLeft
      const top = home.top + dock.clientTop + more.offsetTop
      const height = more.offsetHeight
      // At the very end of a lecture there may be no scroll space left.
      // Prefer the free gap between "saved" and "fold", even below home.
      const row = footers[0]
      const target = row
        ? Math.min(
            document.documentElement.clientHeight - height - 5,
            Math.round(row.top + (row.height - height) / 2),
          )
        : top
      const pos = dockOffset({ left, top: target, width: more.offsetWidth, height }, boxes)
      more.style.translate = pos.x + 'px ' + (target - top + pos.y) + 'px'
    } else if (more) more.style.translate = ''
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(position)
  }
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  window.visualViewport?.addEventListener('resize', schedule)
  ui.addEventListener('pointerup', schedule, true)
  ui.addEventListener('focusin', schedule, true)
  new ResizeObserver(schedule).observe(dock)
  return schedule
}
