import { creatorButtons } from '../../surfaces/creators.js'
import type { Entry, Module } from '../../contracts'
import { btn, el } from '../../surfaces/dom.js'
import styles from './style.css'
import { neighbours, ids, indexLinks } from '../../data/links.js'

import { feedback } from './feedback.js'
import { linkDisplay, hint, arrow } from './view.js'
export default {
  styles,
  display: linkDisplay,
  id: 'relations',
  label: '笔记关联',
  description: '把本页的划线、图片、代码和其他笔记互相关联',
  activate(c) {
    const local = (n: Entry) => !!n && !n.deletedAt && n.page === location.pathname
    let pasteTarget: Entry, panelBody: HTMLElement
    const caption = (n: Entry) =>
      c.labelFor(n.kind) +
      ' · ' +
      (n.anchor.type === 'range'
        ? n.anchor.exact + (n.kind === 'recall' ? ' · ' + n.payload.text : '')
        : c.describe(n)
      ).slice(0, 80)
    const linked = (n: Entry): Entry[] => neighbours(c.data(), n)
    async function toggle(source: Entry, other: Entry, connect: boolean) {
      let a = c.get(source.id),
        b = c.get(other.id)
      if (!local(a) || !local(b) || a.id === b.id) return c.say('请重新选择当前页的记录')
      if (ids(b).includes(a.id)) [a, b] = [b, a]
      const old = ids(a)
      if (old.includes(b.id) === connect) return
      const relatedIds = connect ? [...old, b.id] : old.filter((x) => x !== b.id)
      await c.update(a, { extensions: { ...a.extensions, relatedIds } })
      c.say(connect ? '已关联，可从两端查看' : '已解除关联，内容已保留')
    }
    function actions(
      parent: HTMLElement,
      resolve: () => Promise<Entry>,
      source?: Entry,
      menu = false,
    ) {
      const countTools = creatorButtons(
        c,
        parent,
        () => {
          c.close()
          c.use('clearSelection')?.()
          return { x: 0, y: 0, resolve: async () => c.pointFor(await resolve()) }
        },
        { limit: menu ? 3 : Infinity, title: '添加关联', className: 'rel-create' },
      )
      if (menu) {
        if (c.display().shortcut === 'yes' && c.enabled('code')) {
          const active = (source ? linked(source) : []).filter((n) => n.kind === 'code')
          if (active.length)
            btn(
              parent,
              '看代码' + (active.length > 1 ? ' ' + active.length : ''),
              async () => {
                const mark = await resolve()
                if (active.length === 1) c.jump(active[0].id)
                else open(mark)
              },
              '查看与此处关联的代码',
              'rel-view-code',
            )
          if (
            c
              .data()
              .some((n) => local(n) && n.kind === 'code' && !active.some((v) => v.id === n.id))
          ) {
            btn(
              parent,
              '连已有代码',
              async () => open(await resolve(), false, 'code'),
              '选取本页已有代码，保留原位置',
              'rel-pick-code',
            )
          }
        }
        const count = source ? linked(source).length : 0
        btn(
          parent,
          count ? '关联 ' + count : '关联',
          async () => open(await resolve()),
          '关联本页已有内容',
          'rel-open',
        )
      }
      return countTools
    }
    function open(source: Entry, quick = false, kind = '') {
      const n = c.get(source.id)
      if (!local(n)) return
      if (quick) {
        const entries = linked(n)
        const target = entries.find((v) => v.anchor.type === 'range') || entries[0]
        if (target) return c.jump(target.id)
      }
      let query = ''
      pasteTarget = n
      panelBody = c.panel('本页关联', (p) => {
        const target = c.get(n.id)
        if (!local(target)) {
          c.close()
          return
        }
        const title = el('div', p, 'rel-title', caption(target))
        title.title = caption(target)
        const row = el('div', p, 'row rel-actions')
        if (actions(row, async () => target))
          el('small', p, '', '也可在此面板打开时按 Ctrl+V 粘贴截图或代码')
        const current = linked(target)
        el('strong', p, 'rel-label', '已关联 · ' + current.length)
        for (const other of current) {
          const d = el('div', p, 'row rel-item')
          btn(d, caption(other), () => c.jump(other.id), '跳转至关联内容', 'rel-jump')
          btn(d, '解除', () => toggle(target, other, false), '仅解除关联')
        }
        const seen = new Set([target.id, ...current.map((x) => x.id)])
        const candidates = c
          .data()
          .filter((m) => local(m) && !seen.has(m.id))
          .sort((a, b) => b.updatedAt - a.updatedAt)
        el('strong', p, 'rel-label', kind === 'code' ? '选择要关联的代码' : '关联已有内容')
        if (kind) btn(p, '全部类型', () => open(target))
        const search = el('input', p)
        search.type = 'search'
        search.placeholder = '搜索本页高亮、代码、图片和笔记'
        search.value = query
        const list = el('div', p)
        function show() {
          list.replaceChildren()
          const matches = candidates
            .filter((m) => !kind || m.kind === kind)
            .filter((m) =>
              [
                caption(m),
                m.payload.text,
                m.anchor.q,
                m.anchor.type === 'range' ? m.anchor.exact : '',
              ]
                .join(' ')
                .toLowerCase()
                .includes(query.toLowerCase()),
            )
          if (!matches.length) el('small', list, '', query ? '没有匹配的内容' : '暂无其他记录')
          for (const other of matches) {
            const d = el('div', list, 'row rel-item')
            btn(d, caption(other), () => c.jump(other.id), '查看原位置', 'rel-jump')
            btn(
              d,
              '关联',
              async () => {
                await toggle(target, other, true)
                if (kind === 'code' && linked(c.get(target.id)).some((v) => v.id === other.id))
                  c.jump(other.id)
              },
              '关联此项',
              'rel-add',
            )
          }
        }
        search.oninput = () => {
          query = search.value
          show()
        }
        show()
      })
    }
    let index = new Map()
    const reaction = feedback(c, (id) => index.get(id) || [])
    function prepare(records) {
      reaction.clear()
      index = indexLinks(records.filter(local))
    }
    function decorate(r, n: Entry) {
      const entries = index.get(n.id) || []
      const prefs = c.display()
      const slot = r.body.querySelector('[data-card-meta]')
      const sourceSlot = slot?.dataset.cardMeta === 'source'
      const compact = sourceSlot && prefs.code === 'no'
      const sig = JSON.stringify([
        entries.map((m) => [m.id, m.revision]),
        prefs,
        !!n.layout.collapsed,
        !!r.editor,
      ])
      const trigger = r.relate
      if (trigger.dataset.sig === sig && r.slot === slot && (!r.mini || r.body.contains(r.mini)))
        return
      r.slot = slot
      r.mini?.remove()
      r.mini = null
      trigger.dataset.sig = sig
      trigger.classList.toggle('rel-count', !!entries.length)
      const first = entries.find((x) => x.anchor.type === 'range') || entries[0]
      const detail = first
        ? first.anchor.type === 'range'
          ? first.anchor.exact
          : caption(first)
        : ''
      if (
        (first || sourceSlot) &&
        !compact &&
        !r.editor &&
        !n.layout.collapsed &&
        !r.def.lockRatio &&
        ['summary', 'count'].includes(prefs.mode)
      ) {
        if (!first)
          r.mini = btn(
            slot,
            '＋关联',
            () => open(r.n),
            '关联已有高亮、笔记或释义',
            'rel-mini rel-unlinked',
          )
        else
          r.mini = hint(slot || r.body, prefs, detail, entries.length, !!slot && !sourceSlot, (e) =>
            open(r.n, e.shiftKey),
          )
      }
      trigger.hidden = prefs.mode === 'off' || !!r.mini
      trigger.style.fontSize = entries.length ? prefs.size + 'px' : ''
      trigger.textContent = entries.length ? String(entries.length) : '关联'
      if (entries.length) arrow(trigger)
      trigger.title = first ? detail.slice(0, 80) + ' · 查看关联，Shift + 点击跳转' : '关联本页笔记'
      trigger.setAttribute(
        'aria-label',
        first ? '查看 ' + entries.length + ' 条关联' : '关联本页笔记',
      )
    }
    c.provide('relations', {
      useSelection: () => c.display().dock === 'selection',
      open,
      actions,
      prepare,
      decorate,
      point() {
        if (!panelBody?.isConnected || panelBody.closest('[hidden]') || !local(pasteTarget))
          return null
        return { ...c.pointFor(pasteTarget), free: true }
      },
    })
  },
} satisfies Module
