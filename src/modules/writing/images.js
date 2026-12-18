import { FileHandler } from '@tiptap/extension-file-handler'
import { TextSelection } from '@tiptap/pm/state'
import { imageFile, imageTypes } from '../../data/pictures.js'
import { imageView } from './image-view.js'
import { baseImage } from './schema.js'

export function localImages(assets, notify, reveal) {
  const jobs = new Set()
  async function add(editor, filesToAdd, pos) {
    const bookmark =
      pos == null
        ? editor.state.selection.getBookmark()
        : TextSelection.near(editor.state.doc.resolve(pos)).getBookmark()
    const job = { bookmark }
    jobs.add(job)
    job.task = (async () => {
      const nodes = []
      for (const file of filesToAdd) {
        try {
          const data = await imageFile(file)
          const src = assets.register(data)
          nodes.push({ type: 'image', attrs: { src, alt: file.name || '截图' } })
        } catch (err) {
          notify(err.message)
        }
      }
      if (!nodes.length || editor.isDestroyed) return
      const selection = job.bookmark.resolve(editor.state.doc)
      const { $from } = selection
      const range =
        $from.parent.type.name === 'codeBlock'
          ? $from.after()
          : { from: selection.from, to: selection.to }
      editor.chain().insertContentAt(range, nodes).run()
      // TrailingNode keeps a writable line after a terminal picture.
      const { state } = editor
      const key = nodes.at(-1).attrs.src
      let end
      state.doc.descendants((n, i) => {
        if (n.type.name === 'image' && n.attrs.src === key) end = i + n.nodeSize
      })
      if (end != null) {
        const tr = state.tr
        if (!tr.doc.nodeAt(end)?.isTextblock || tr.doc.nodeAt(end).type.name === 'codeBlock')
          tr.insert(end, state.schema.nodes.paragraph.create())
        editor.view.dispatch(
          tr.setSelection(TextSelection.near(tr.doc.resolve(end), 1)).scrollIntoView(),
        )
      }
      editor.view.focus()
      reveal()
    })()
      .catch((e) => notify(e.message))
      .finally(() => jobs.delete(job))
    return job.task
  }
  const Image = baseImage.extend({
    addNodeView() {
      return (props) => imageView(props, assets, reveal)
    },
  })
  return {
    extensions: [
      Image,
      FileHandler.configure({
        allowedMimeTypes: imageTypes.split(','),
        consumePasteEvent: true,
        onPaste: (editor, list) => add(editor, list),
        onDrop: add,
      }),
    ],
    add,
    map: (tr) => {
      for (const j of jobs) j.bookmark = j.bookmark.map(tr.mapping)
    },
    loading: () => jobs.size > 0,
    pending: () => (jobs.size ? Promise.all([...jobs].map((j) => j.task)) : null),
  }
}
