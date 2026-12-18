import { observeWriting } from './viewport.js'
import { dockHome, writingScroll } from '../../surfaces/clearance.js'
import { Editor, Extension } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
import { imageTypes } from '../../data/pictures.js'
import { writingSession } from '../../data/writing-session.js'
import { writingAssets } from '../../data/writing-assets.js'
import { el, btn, saveShortcut } from '../../surfaces/dom.js'
import { Placeholder } from '@tiptap/extension-placeholder'
import { Suggestion, exitSuggestion } from '@tiptap/suggestion'
import { validateDoc } from './schema.js'
import { clipboardProps, prepareHTML } from './clipboard.js'
import { typingExtensions, headingMenu, markdownKey } from './markdown.js'
import { codeExtension, insertCode } from './code.js'
import { paragraph } from './fields.js'
import { tableMenu, syncTableMenu } from './table.js'
import { localImages } from './images.js'

export function writingController(
  {
    read,
    write,
    lookup,
    continueCopy,
    notify,
    busy,
    header,
    syntax,
    complete,
    toggleTheme,
    markdown,
  },
  view,
) {
  const { sheet, tail, draft } = view
  const status = el('span', tail, 'write-status')
  status.hidden = !!draft
  status.setAttribute('role', 'status')
  const picker = el('input', sheet)
  picker.type = 'file'
  picker.accept = imageTypes
  picker.multiple = true
  picker.hidden = true
  const mount = el('div', sheet, 'write-page')
  const menus = new Set()
  function syncMenus(ed) {
    if (!menus.size) return
    const { $from, empty } = ed.state.selection
    const code = empty ? $from.parent.type.name === 'codeBlock' : ed.isActive('codeBlock')
    const level = String(
      empty
        ? $from.parent.type.name === 'heading'
          ? $from.parent.attrs.level
          : 0
        : ed.getAttributes('heading').level || 0,
    )
    const table = ed.isActive('table')
    for (const menu of menus) {
      if (!menu.isConnected) {
        menus.delete(menu)
        continue
      }
      if (menu.disabled !== code) menu.disabled = code
      if (menu.classList.contains('write-table')) syncTableMenu(menu, table)
      else if (menu.value !== level) menu.value = level
    }
  }
  let editor, images, assets, scrollFrame, failed, originalDoc
  const store = writingSession({
    write,
    report,
    notify,
    readDraft: () => ({ doc: editor.getJSON(), text: editor.getText({ blockSeparator: '\n' }) }),
    waitForFiles: () => images?.pending(),
    batch: (doc, base) => assets.batch(doc, base),
    onFork(id, copy) {
      if (!mount.isConnected || !editor) return
      const original = lookup(id)
      const active = editor.view.hasFocus()
      sync(original && !original.deletedAt ? original : null)
      if (active) continueCopy(copy)
    },
  })
  const { dirty, flush } = store
  function report(message, error = false) {
    if (status.textContent !== message) status.textContent = message
    status.classList.toggle('write-error', error)
  }
  // Recheck after the spacer has followed the editor size, including image decode.
  function reveal() {
    if (draft || scrollFrame) return
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0
      revealNow()
    })
  }
  function revealNow() {
    if (!editor?.isFocused || editor.view.composing || sheet.hidden || !sheet.isConnected) return
    const caret = editor.view.coordsAtPos(editor.state.selection.head)
    const screen = window.visualViewport
    const offset = screen?.offsetTop || 0
    const by = writingScroll(
      caret,
      tail.getBoundingClientRect(),
      dockHome(sheet.getRootNode().querySelector('.dock')),
      Math.max(header(), offset) + 61,
      (screen?.height || innerHeight) + offset,
    )
    if (by) window.scrollBy({ top: by, behavior: 'instant' })
  }
  // Reopening is a selection change. Do not create a saved revision or an undo
  // step for a trailing paragraph missing from older imported documents.
  function resume() {
    wake()
    if (!editor || sheet.hidden || busy() || editor.view.composing) return
    const { view, state } = editor
    const tr = state.tr.setMeta('addToHistory', false).setMeta('preventUpdate', true)
    if (tr.doc.lastChild?.type !== state.schema.nodes.paragraph)
      tr.insert(tr.doc.content.size, state.schema.nodes.paragraph.create())
    tr.setSelection(TextSelection.atEnd(tr.doc))
    view.dispatch(tr)
    view.focus()
    return revealNow
  }
  function changed({ editor: ed, transaction }) {
    if (draft) {
      draft.onChange?.()
      return
    }
    store.change(ed.view.composing)
    // ResizeObserver on the sheet and the card already schedules geometry
    // changes. Do not reflow the entire lecture for each same-line edit.
    if (ed.view.composing) return
    if (!transaction.getMeta('imageResize')) reveal()
  }
  status.onclick = () => {
    if (status.classList.contains('write-error')) flush()
  }
  function destroy() {
    cancelAnimationFrame(scrollFrame)
    scrollFrame = 0
    editor?.destroy()
    mount.replaceChildren()
    assets = images = editor = originalDoc = null
    mount.style.minHeight = ''
  }
  function start(n) {
    destroy()
    validateDoc(n.payload.doc)
    store.reset(n)
    failed = false
    assets = writingAssets(n, read)
    images = localImages(assets, notify, reveal)
    const clipboard = clipboardProps(() => editor, markdown)
    editor = new Editor({
      element: mount,
      injectCSS: false,
      enableContentCheck: true,
      extensions: [
        ...typingExtensions(markdown),
        codeExtension(syntax, notify, toggleTheme, markdown),
        ...images.extensions,
        ...(complete
          ? [
              Extension.create({
                name: 'localCompletions',
                priority: 1100,
                addProseMirrorPlugins() {
                  return [Suggestion(complete(this.editor, () => exitSuggestion(this.editor.view)))]
                },
              }),
            ]
          : []),
        Placeholder.configure({
          placeholder: ({ node }) =>
            node.type === 'paragraph'
              ? draft?.placeholder ||
                (n.kind === 'space'
                  ? '直接写字或粘贴截图。输入 ··· 回车写代码，再输一行 ··· 回车退出'
                  : '直接写字或粘贴截图')
              : '',
          showOnlyCurrent: true,
          showOnlyWhenEditable: true,
        }),
      ],
      content: n.payload.doc || { type: 'doc', content: [{ type: 'paragraph' }] },
      editorProps: {
        attributes: {
          class: 'write-body',
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-label': draft?.label || (n.kind === 'space' ? '留白正文' : '页边正文'),
          spellcheck: 'false',
          translate: 'no',
          autocorrect: 'off',
          writingsuggestions: 'false',
          autocapitalize: 'off',
        },
        scrollThreshold: { top: 78, right: 8, bottom: 88, left: 8 },
        scrollMargin: { top: 94, right: 8, bottom: 105, left: 8 },
        transformPastedHTML: prepareHTML,
        handleDOMEvents: {
          paste: clipboard.paste,
          beforeinput: (view, event) => {
            // A keyboard or text expander can commit multiple lines at once.
            // Native editing splits <code> into siblings outside the node view.
            if (
              event.inputType !== 'insertText' ||
              !event.cancelable ||
              event.isComposing ||
              view.composing ||
              !/[\r\n]/.test(event.data || '')
            )
              return false
            const { selection, tr } = view.state
            if (
              !(selection instanceof TextSelection) ||
              !selection.$from.sameParent(selection.$to) ||
              !selection.$from.parent.type.spec.code
            )
              return false
            event.preventDefault()
            view.dispatch(tr.insertText(event.data.replace(/\r\n?/g, '\n')).scrollIntoView())
            return true
          },
          compositionstart: () => {
            if (!draft) store.pause()
            return false
          },
          compositionend: () => {
            if (!draft) {
              store.schedule()
              reveal()
            }
            return false
          },
          keydown: (view, e) => {
            // The IME owns candidate selection. Skip editor keymaps without cancelling the native event.
            if (e.isComposing || view.composing || e.keyCode === 229) return true
            if (saveShortcut(e)) {
              e.preventDefault()
              e.stopPropagation()
              if (!e.repeat) {
                if (draft) draft.submit?.()
                else flush()
              }
              return true
            }
            clipboard.key(e)
            if (markdownKey(editor, e, markdown())) return true
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !editor.isActive('codeBlock')) {
              e.preventDefault()
              if (draft) draft.submit?.()
              else {
                editor.commands.blur()
                flush()
              }
              return true
            }
            if (e.key === 'Escape' && !mount.querySelector('.assist')) {
              e.stopPropagation()
              editor.commands.blur()
              flush()
              return true
            }
            return false
          },
        },
      },
      onUpdate: changed,
      onTransaction: ({ transaction, editor: ed }) => {
        images.map(transaction)
        if ((transaction.docChanged || transaction.selectionSet) && !ed.view.composing)
          syncMenus(ed)
      },
      onBlur: () => {
        if (!draft && dirty()) flush()
        if (!draft && !near) cool()
      },
      onFocus: store.begin,
    })
    syncMenus(editor)
    originalDoc = editor.state.doc
  }
  // Keep the layout slot and a cheap text preview, but no editor, parsed
  // document, image data, syntax cache or key handlers outside the viewport.
  let latest,
    near = false,
    timer,
    disposed = false
  const stop = draft
    ? () => {}
    : observeWriting(mount, (visible) => {
        near = visible
        if (visible && latest) wake()
        else cool()
      })
  function rest(n, height = 0) {
    mount.replaceChildren()
    mount.style.minHeight = height ? height + 'px' : ''
    if (!n) return
    report('已保存')
    const preview = el('div', mount, 'write-rest')
    preview.textContent = (n.payload.text || '').slice(0, 12000)
    if (height) preview.style.maxHeight = height + 'px'
  }
  function cool() {
    clearTimeout(timer)
    if (disposed || (near && latest) || !editor) return
    timer = setTimeout(() => {
      if (disposed || (near && latest) || !editor || editor.view.composing || editor.isFocused)
        return
      if (latest && !latest.revision) return
      if (dirty()) {
        if (!status.classList.contains('write-error')) cool()
        return
      }
      if (!latest) {
        destroy()
        return
      }
      const height = mount.offsetHeight
      const n = lookup(latest.id)
      if (n && n.revision >= latest.revision) latest = n
      destroy()
      rest(latest, height)
    }, 420)
  }
  function wake() {
    clearTimeout(timer)
    if (!disposed && !editor && latest && !sheet.hidden) load(latest)
  }
  mount.addEventListener(
    'pointerdown',
    (e) => {
      if (!editor && latest && !busy()) {
        wake()
        if (editor) editor.commands.focus('end')
      }
    },
    true,
  )
  function sync(n) {
    if (disposed) return
    const previous = latest
    latest = n
    if (!n) {
      clearTimeout(timer)
      if (!dirty() && !editor?.view.composing) {
        if (editor) destroy()
        else if (previous) rest(null)
      } else cool()
      report('')
      return
    }
    if (!editor && !near && n.revision) {
      if (previous !== n) rest(n)
      return
    }
    load(n)
  }
  function load(n) {
    if (dirty() || editor?.view.composing) return
    if (!editor || !store.current(n)) {
      if (failed === n.revision) return
      try {
        start(n)
      } catch (err) {
        failed = n.revision
        mount.textContent = '正文无法打开。原始记录仍保留在备份中。'
        console.error(err)
      }
    } else store.adopt(n)
  }
  picker.onchange = () => {
    if (editor && picker.files.length) images.add(editor, [...picker.files])
    picker.value = ''
  }
  function focus(position = 'end') {
    wake()
    if (!editor || sheet.hidden || busy()) return
    editor.commands.focus(position)
    requestAnimationFrame(reveal)
  }
  function tools(parent) {
    if (!draft) {
      parent.addEventListener('pointerdown', wake, true)
      parent.addEventListener('focusin', wake, true)
    }
    menus.add(headingMenu(parent, () => editor))
    menus.add(tableMenu(parent, () => editor))
    if (editor) syncMenus(editor)
    for (const [label, title, command] of [
      ['B', '加粗 · Ctrl+B', 'toggleBold'],
      ['高亮', '高亮选中内容', 'toggleHighlight'],
    ]) {
      const button = btn(
        parent,
        label,
        () => editor?.chain().focus()[command]().run(),
        title,
        'write-format',
      )
      button.onmousedown = (e) => e.preventDefault()
    }
    const pic = btn(
      parent,
      '图片',
      () => {
        if (editor && !busy()) picker.click()
      },
      '在光标处插入图片 · 也可以直接粘贴截图',
      'write-pic',
    )
    const code = btn(
      parent,
      '代码块',
      () => {
        if (editor && !busy() && insertCode(editor) === false) notify('请在文字段落里插入代码块')
      },
      '行首输入 ··· 后回车写代码，再输一行 ··· 后回车返回正文',
      'write-add-code',
    )
    for (const b of [pic, code]) b.onmousedown = (e) => e.preventDefault()
  }
  return {
    text: () => editor?.getText({ blockSeparator: '\n' }) || '',
    appendText(text) {
      if (!editor || !text || editor.view.composing) return false
      const { content, lastChild } = editor.state.doc
      const to = content.size
      const blank = lastChild?.type.name === 'paragraph' && !lastChild.content.size
      const from = blank ? to - lastChild.nodeSize : to
      return editor
        .chain()
        .insertContentAt({ from, to }, text.split(/\r?\n/).map(paragraph))
        .focus('end')
        .run()
    },
    canDiscard: () =>
      !!editor &&
      !dirty() &&
      !editor.view.composing &&
      !editor.state.doc.textContent.trim() &&
      editor
        .getJSON()
        .content.every(
          (block) =>
            block.type === 'paragraph' && !block.content?.some((child) => child.type !== 'text'),
        ),
    changed: () =>
      !!editor && (editor.view.composing || images.loading() || !editor.state.doc.eq(originalDoc)),
    reset: start,
    async snapshot(target) {
      let job
      while ((job = images?.pending())) await job
      if (!editor) throw Error('编辑面板已关闭')
      if (editor.view.composing) throw Error('请先完成输入法选词')
      const version = editor.state.doc
      const doc = editor.getJSON()
      const text = editor.getText({ blockSeparator: '\n' }).trim()
      const batch = await assets.batch(doc, target || { assetIds: [] })
      return {
        payload: { writing: true, doc, text },
        asset: batch?.asset,
        committed(record) {
          originalDoc = version
          batch?.committed(record.assetIds)
        },
      }
    },
    sync,
    focus,
    resume,
    tools,
    flush,
    dirty,
    dispose() {
      disposed = true
      stop()
      clearTimeout(timer)
      latest = null
      if (!draft && dirty()) flush().finally(destroy)
      else destroy()
    },
  }
}
