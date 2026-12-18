import { send } from '../../data/store.js'
import type { Module } from '../../contracts'
import { btn, el, select } from '../../surfaces/dom.js'
export default {
  id: 'index',
  label: '笔记索引',
  description: '按原文、章节或状态搜索，点击返回原位置',
  optional: ['study'],
  activate(c) {
    let refresh
    c.refresh(() => refresh?.())
    c.command({
      id: 'open',
      label: '索引',
      group: 'primary',
      order: 20,
      keywords: '搜索 笔记 状态 筛选',
      run: () => {
        const root = c.panel('讲义笔记'),
          q = el('input', root)
        q.type = 'search'
        q.placeholder = '搜索标题、内容、原文和章节'
        q.setAttribute('aria-label', q.placeholder)
        q.enterKeyHint = 'search'
        const row = el('div', root, 'row')
        const range = select(
          row,
          ['全部讲义', '本页', '待定位 · 本页', '冲突副本', '回收站', '独立笔记'].map((x, i) => [
            '' + i,
            x,
          ]),
          '0',
          () => refresh(),
        )
        const filters = c.use('filters')
        const study =
          filters &&
          select(
            row,
            ['全部状态', ...filters].map((x, i) => ['' + i, x]),
            '0',
            () => refresh(),
          )
        const list = el('div', root)
        let ticket = 0,
          pending = Promise.resolve()
        const draw = async (request: number) => {
          const tab = +range.value,
            query = q.value.trim()
          const ids = await send({ op: 'index.query', query })
          if (request !== ticket || !root.isConnected) return
          const missing = new Set(c.missing())
          const items = ids
            .map(c.get)
            .filter(
              (n) =>
                n &&
                !!n.deletedAt === (tab === 4) &&
                (tab !== 1 || n.page === location.pathname) &&
                (tab !== 2 || missing.has(n)) &&
                (tab !== 3 || n.conflict) &&
                (tab !== 5 || (n.kind === 'text' && n.anchor.type === 'page')) &&
                (!study || !+study.value || c.use('filterValue')(n) === +study.value - 1),
            )
          list.replaceChildren()
          el('small', list, '', items.length + ' 条')
          if (!items.length) {
            el(
              'small',
              list,
              'item',
              query
                ? '没找到匹配的笔记，试试其他关键词或筛选条件。'
                : tab === 4
                  ? '回收站为空'
                  : '当前范围内还没有笔记',
            )
          }
          let offset = 0
          function appendPage() {
            const batch = items.slice(offset, offset + 60)
            offset += batch.length
            for (const n of batch) {
              const d = el('div', list, 'item'),
                badge = c.use('badge')?.(n)
              const independent = n.anchor.type === 'page'
              if (badge) {
                d.style.borderLeft = '3px solid ' + badge.color
                d.style.paddingLeft = '9px'
              }
              el(
                'small',
                d,
                '',
                [
                  independent ? '独立笔记' : '',
                  badge?.name,
                  n.anchor.title || n.page,
                  n.conflict ? '冲突副本' : '',
                ]
                  .filter(Boolean)
                  .join(' · '),
              )
              if (n.deletedAt) {
                el('div', d, '', c.describe(n).slice(0, 90))
                btn(d, '恢复', () => c.restore(n))
              } else
                btn(
                  d,
                  c.describe(n).slice(0, 96),
                  () => c.jump(n.id),
                  independent ? '打开笔记' : '定位到原文',
                  'name',
                )
              if (n.anchor.q) el('small', d, '', n.anchor.q.slice(0, 75))
              if (missing.has(n)) btn(d, '重新关联', () => c.link(n))
              if (!n.deletedAt)
                btn(d, '移入回收站', async (event: MouseEvent) => {
                  if (event.detail > 1 || !(await c.finishEdit())) return
                  await c.trash(n, c.labelFor(n.kind))
                })
            }
            if (offset < items.length) {
              const more = btn(list, '显示更多', () => {
                more.remove()
                appendPage()
              })
            }
          }
          appendPage()
        }
        const run = () => {
          const request = ++ticket
          list.setAttribute('aria-busy', 'true')
          pending = draw(request)
            .catch(() => {
              if (request === ticket) list.textContent = '索引暂不可用，请重新打开索引。'
            })
            .finally(() => {
              if (request === ticket) list.removeAttribute('aria-busy')
            })
        }
        refresh = run
        c.onDismiss(() => {
          ticket++
          if (refresh === run) refresh = null
        })
        q.oninput = (e: InputEvent) => {
          if (!e.isComposing) run()
        }
        q.oncompositionend = run
        q.onkeydown = (e) => {
          if (
            e.key !== 'Enter' ||
            e.isComposing ||
            e.keyCode === 229 ||
            e.repeat ||
            e.altKey ||
            e.ctrlKey ||
            e.metaKey ||
            e.shiftKey
          )
            return
          // Never select a destructive action or restore a recycled item on Enter.
          e.preventDefault()
          const request = ticket
          void pending.then(() => {
            if (request === ticket && root.isConnected) list.querySelector('button.name')?.click()
          })
        }
        refresh()
        q.focus({ preventScroll: true })
      },
    })
  },
} satisfies Module
