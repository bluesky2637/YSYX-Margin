import { hasWriting } from '../../data/writing.js'
import { btn } from '../../surfaces/dom.js'
import { initialPaper, renamed, resized, titleOf, titleLimit } from './content.js'
import { editTitle } from '../../surfaces/title-editor.js'

export function moveControl(c, parent, n, service) {
  btn(parent, '移入留白', () =>
    c.choose(async (point) => {
      if (!point.region) return c.say('请选择留白中的空处')
      const base = c.get(n.id)
      if (!base || base.deletedAt) return
      const target = c.place({ ...point, auto: true }, base.layout.width)
      // Explicit menu insertion follows the new-card policy. A free drag keeps its own size.
      const where = Object.hasOwn(c.display(), 'width_' + base.kind)
        ? service.prepare(target, base.kind)
        : target
      await c.update(base, {
        anchor: base.anchor.type === 'page' ? base.anchor : where.anchor,
        layout: { ...base.layout, ...where.layout },
      })
    }, '点选一块留白的空处 '),
  )
}

export function insertCommands(c, { service, atBlock, reopen }) {
  async function insert(point) {
    if (point?.region) return service.jump(point.region)
    const where = c.place({ x: point?.x, y: point?.y, block: point?.block, free: false }, 240)
    const prev = atBlock(c.block(where))
    if (prev) {
      if (prev.layout.collapsed) return reopen(prev.id)
      service.jump(prev.id)
      return service.write(prev.id)
    }
    const n = await c.add(initialPaper(!!c.use('writing') && c.display().inputMode !== 'canvas'), {
      anchor: where.anchor,
    })
    c.relayout()
    requestAnimationFrame(() => {
      if (c.active() && service.jump(n.id)) service.write(n.id)
    })
  }
  c.command({
    id: 'insert',
    label: '插入留白',
    keywords: '问题 空白 段间 空间',
    group: 'insert',
    order: 40,
    run: insert,
  })
  c.command({
    id: 'quick',
    label: '留白',
    order: 15,
    pinned: () => c.display().shortcut === 'show',
    keywords: '问题 空白 段间 正文',
    run: () => c.choose(insert, '点选正文段落，在下方插入留白 '),
  })
}

export function paperCommands(c, id, expandedHeight) {
  function current() {
    const n = c.get(id)
    if (!n || n.deletedAt) throw Error('留白已移除')
    return n
  }
  return {
    async rename() {
      if (c.busy() || !(await c.finishEdit())) return
      const value = titleOf(current().payload)
      editTitle(c, {
        label: '修改留白标题',
        value,
        limit: titleLimit,
        placeholder: '例如，为什么 128 字节的 logbuf 能记录上万条指令？',
        hint: '回车或点外面保存，Esc 取消。清空可恢复「留白」。',
        escapeCancels: true,
        async save(text) {
          const base = current()
          const payload = renamed(base.payload, text)
          if (titleOf(payload) === value) return
          if (titleOf(base.payload) !== value) {
            c.say('标题已在别处更改，请重新打开后再修改')
            return false
          }
          await c.update(base, { payload })
        },
      })
    },
    async resize(delta) {
      if (!(await c.finishEdit())) return
      const base = current()
      const visible = expandedHeight(base.payload.height)
      const payload = resized(base.payload, delta, visible)
      if (payload === base.payload)
        return c.say(
          delta < 0 && visible > payload.height ? '已按内容高度保留空间' : '已达到可调高度边界',
        )
      await c.update(base, { payload })
      if (delta < 0 && expandedHeight(payload.height) > payload.height)
        c.say('已按内容高度保留空间')
    },
    async remove() {
      if (!(await c.finishEdit())) return
      const count = c.data().filter((n) => !n.deletedAt && n.layout.layer?.id === id).length
      const n = current()
      const prompt = [
        hasWriting(n.payload) ? '正文、代码块和插图将随留白移入回收站。' : '',
        count ? count + ' 张独立卡片将回到页边。' : '',
      ].join('')
      if (!prompt || confirm(prompt + '继续吗？')) await c.trash(n, '留白')
    },
  }
}
