declare const chrome: any
import type { Module, Entry } from '../../contracts'
import { el, btn } from '../../surfaces/dom.js'
import { cleanSelection, matchesCard, lookupURL } from './protocol.js'
import { send } from '../../data/store.js'
export default {
  requires: ['writing'],
  id: 'cambridge',
  label: '剑桥选义',
  description: '词卡查词，选中剑桥释义后点扩展图标带回。确认后再保存。',
  activate(c) {
    function preview(n: Entry, text: string) {
      const p = c.panel('剑桥选义 · ' + n.payload.word)
      el('small', p, '', '当前释义')
      el('p', p, '', n.payload.text || '暂未填写')
      el(
        'small',
        p,
        '',
        text
          ? '请核对词义，可改成自己的理解再保存。'
          : '在剑桥选中一条释义，点浏览器的页边笔记扩展图标带回。也可在下方粘贴。',
      )
      const editor = c.use('writing')!
      const draft = editor.line(p, text, {
        label: '剑桥选义',
        placeholder: '填写简短释义',
        cls: 'dictionary-draft',
      })
      draft.focus()
      let pending = false
      async function commit(append) {
        if (draft.text().length > 360) return c.say('请将简短释义控制在 360 字以内')
        const value = cleanSelection(draft.text())
        if (!value) return c.say('请先填写简短释义')
        if (pending) return
        pending = true
        try {
          if (!(await c.finishEdit())) return
          const latest = c.get(n.id)
          if (!matchesCard(latest, n.payload.word, location.pathname))
            return c.say('原词卡已变化，请重新查词')
          if (latest.revision !== n.revision) {
            preview(latest, value)
            return c.say('释义刚刚有改动，请核对后保存')
          }
          const next = append && latest.payload.text ? latest.payload.text + '\n' + value : value
          const added = editor.seed(value)
          const doc = append
            ? {
                type: 'doc',
                content: [...latest.payload.doc.content, ...(added.doc as any).content],
              }
            : added.doc
          await c.update(latest, {
            payload: { ...latest.payload, doc, text: next },
            ...(!append ? { assetIds: [] } : {}),
          })
          if (p.isConnected) c.close()
          c.jump(n.id)
          c.say('已保存到 ' + n.payload.word + ' 词卡')
        } finally {
          pending = false
        }
      }
      if (n.payload.text) btn(p, '追加释义', () => commit(true), '保留旧释义', 'primary')
      btn(
        p,
        n.payload.text ? '替换释义' : '保存到词卡',
        () => commit(false),
        '保存到当前词卡',
        n.payload.text ? '' : 'primary',
      )
      btn(p, '取消', c.close)
    }
    function receive(m, sender, reply) {
      if (sender.id !== chrome.runtime.id || sender.tab || m?.op !== 'dictionary.preview') return
      const n = c.get(m.card),
        text = cleanSelection(m.text)
      if (
        !c.active() ||
        c.busy() ||
        !c.enabled('vocabulary') ||
        !text ||
        m.page !== location.pathname ||
        !matchesCard(n, m.word, m.page)
      ) {
        reply(false)
        return
      }
      c.visible()
      preview(n, text)
      reply(true)
    }
    const bus = chrome.runtime.onMessage
    if (bus?.removeListener) {
      bus.addListener(receive)
      c.scope.add(() => bus.removeListener(receive))
    }
    c.provide('dictionary.lookup', (node, n: Entry) => {
      const a = el('a', node, 'dictionary-link', '剑桥')
      a.href = lookupURL(n.payload.word)
      a.title = '到剑桥选择释义，选中后点扩展图标带回'
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.onclick = async (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        preview(n, '')
        try {
          await send({ op: 'dictionary.open', card: n.id, word: n.payload.word })
        } catch {
          c.say('查词窗口未打开，可按 Ctrl 点击剑桥后手动粘贴')
        }
      }
    })
  },
} satisfies Module
