import { btn } from '../../surfaces/dom.js'
import { key } from './terms.js'

const deletableNote = (item) =>
  item.kind === 'text' || (item.local && ['code', 'image', 'ink'].includes(item.kind))

// One policy for both lecture surfaces. The external reader has no write capabilities.
export function commandsFor(
  item,
  { manager = false, prefs = {}, local = false, relations = false },
) {
  const actions = ['jump']
  const definition = item.kind === 'recall'
  if (definition && (manager || prefs.edit !== 'no')) actions.push('edit')
  if (definition && manager && local) actions.push('append')
  if (local && relations && (definition || item.kind === 'highlight')) actions.push('link')
  if (definition || deletableNote(item)) actions.push('trash')
  return actions
}

export function definitionActions(c, { write, reopen }) {
  async function remove(item, range) {
    const note = deletableNote(item)
    if (note && !(await c.finishEdit())) return false
    const snapshot = c.get(item.id)
    if (
      !snapshot ||
      snapshot.deletedAt ||
      (!note && item.kind !== 'recall') ||
      snapshot.kind !== item.kind ||
      snapshot.revision !== item.revision
    ) {
      c.say(note ? '这条笔记已变化，请重新核对' : '这条理解已变化，请重新核对')
      return false
    }
    const label = note ? '笔记' : '「' + snapshot.payload.word + '」这条理解'
    const removed = await c.trash(snapshot, label)
    if (!removed) return false
    if (!item.local && range?.startContainer?.isConnected && c.active())
      reopen(key(note ? item.word : snapshot.payload.word), range)
    return true
  }
  function render(parent, item, { range, hide = () => {}, manager = false } = {}) {
    const relations = c.use('relations')
    const available = commandsFor(item, {
      manager,
      prefs: c.display(),
      local: item.page === location.pathname,
      relations: !!relations,
    })
    const editWord = c.use('vocabulary.edit')
    if (!manager && editWord && item.kind === 'vocabulary' && c.display().edit !== 'no')
      available.push('word')
    const options = {
      word: ['编辑词卡', () => editWord(c.get(item.id), range)],
      jump: [item.local || item.independent ? '打开笔记' : '回原文', () => c.jump(item.id)],
      edit: ['修改这条', () => write(range ? c.anchorFor(range) : null, c.get(item.id))],
      append: ['新增理解', () => write(c.get(item.id).anchor)],
      link: ['关联', () => relations.open(c.get(item.id))],
      trash: [
        '删除',
        () => remove(item, range),
        deletableNote(item)
          ? '仅将这条笔记移入回收站，可撤销'
          : '仅将这条理解移入回收站，保留同词其他记录和附件',
      ],
    }
    for (const id of available) {
      const [label, run, tip] = options[id]
      const button = btn(
        parent,
        label,
        async (event) => {
          if (button.disabled || (id === 'trash' && event.detail > 1)) return
          if (id !== 'trash') hide()
          button.disabled = true
          try {
            await run()
          } finally {
            button.disabled = false
          }
        },
        tip || label,
        'recall-action recall-' + id,
      )
      button.dataset.record = item.id
    }
  }
  return { render, remove }
}
