import { definitionWindow } from './window.js'
import { localEntries } from './local.js'
import { el } from '../../surfaces/dom.js'
import { imageUrl } from '../../data/pictures.js'
import styles from './style.css'
declare const chrome: any
import { definitionActions } from './actions.js'
import { recordManager } from './manager.js'
import { composer } from './composer.js'
import type { Module } from '../../contracts'
import { reader } from './reader.js'
import { recallDisplay } from './timeline.js'
import { collect, term, prefKey, key } from './terms.js'
export default {
  requires: ['writing'],
  styles,
  id: 'recall',
  display: recallDisplay,
  journal: (n, prefs, descriptor) => ({
    ...descriptor('writing')?.journal?.(n, prefs),
    title: n.payload.word,
    text: n.payload.text,
    context: n.payload.context,
  }),
  label: '跨页回看',
  description: '识别保存的词卡和术语，显示术语标记。其他网页可点扩展图标临时回看',
  optional: ['highlight', 'speech', 'ink', 'relations', 'vocabulary'],
  validate: (p) => !!term(p.word) && typeof p.text === 'string' && typeof p.context === 'string',
  summary: (p) => p.word + ' · ' + p.text,
  activate(c) {
    const storage = chrome.storage
    let enabled = false,
      disposed = false,
      stamp = '',
      prevBlocks = null,
      uiUpdate = () => {}
    let items = [],
      localStamp = '',
      compactIds = new Set<string>()
    const direct = (e) => !e.altKey && view.direct(e, compactIds)
    const view = reader(c.ui, {
      blocked: (e) =>
        !c.active() ||
        c.busy() ||
        c.hidden() ||
        c.use('sketch.hit')?.(e) ||
        (e.type === 'click' && c.use('selection.occupied')?.(e) && !direct(e)),
      jump: c.jump,
      preview: (target, item) => {
        const n = c.get(item.id)
        if (n?.kind !== 'image') return c.use('writing')?.preview(target, n)
        const img = el('img', target, 'recall-image')
        img.alt = n.summary
        c.asset(n.assetIds[0])
          .then((data) => {
            if (imageUrl.test(data)) img.src = data
          })
          .catch(() => {
            img.alt = '图片暂时不可用'
          })
        return true
      },
      settings: c.display,
      wordStyle: () => c.use('mark.vocabulary')?.(),
      add: (range) => {
        const a = c.anchorFor(range)
        if (a?.type !== 'range') return c.say('请重新选中本章的词语')
        write(a)
      },
      actions: (parent, item, opts) => actions.render(parent, item, opts),
      speak: c.use('speech.english'),
    })
    c.provide('review.panel', (area, reference) => definitionWindow(c, area, reference))
    c.provide('review.choice', view.choice)
    c.provide('review.direct', direct)
    c.provide('review.local', (next, fallback) => {
      const value = JSON.stringify([fallback, next])
      if (value === localStamp) return
      items = fallback ? next : []
      localStamp = value
      compactIds = new Set(next.map(([, id]) => id))
      refresh()
    })
    const entries = () => {
      const prefs = c.display()
      return collect(c.data(), {
        includeCode: prefs.code === 'yes' && c.enabled('code') && c.enabled('relations'),
        includeText: prefs.text === 'yes' && c.enabled('text'),
        textMatch: prefs.textMatch,
        linkedText: c.enabled('highlight') && c.enabled('relations'),
        wordContext: c.use('mark.vocabulary')?.().context !== 'off',
        vocabulary: prefs.words === 'yes' && c.enabled('vocabulary'),
      })
    }
    function refresh() {
      if (disposed) return
      const roots = c.blocks()
      if (!enabled || c.hidden() || !roots.length) {
        view.reset()
        prevBlocks = null
        return
      }
      const all = entries()
      const signature = JSON.stringify([
        localStamp,
        c.display(),
        c.use('mark.vocabulary')?.(),
        [...all].map(([k, group]) => [
          k,
          group.map((n) => [n.id, n.revision, n.codes?.map((v) => [v.id, v.revision])]),
        ]),
      ])
      if (stamp === signature && roots === prevBlocks) return
      stamp = signature
      prevBlocks = roots
      view.scan(roots, all, localEntries(c, items))
    }
    c.refresh(refresh)
    function changed(d, area) {
      if (area === 'local' && d[prefKey]) {
        enabled = d[prefKey].newValue !== false
        refresh()
        uiUpdate()
      }
    }
    storage.onChanged.addListener(changed)
    storage.local.get([prefKey]).then((values) => {
      if (!disposed) {
        enabled = values[prefKey] !== false
        refresh()
      }
    })
    c.scope.add(() => {
      disposed = true
      storage.onChanged.removeListener?.(changed)
      view.dispose()
    })
    const actions = definitionActions(c, {
      write: (anchor, existing) => write(anchor, existing),
      reopen: view.lookup,
    })
    const write = composer(c, entries, () => enabled, actions.remove)
    c.onSelection({
      order: 15,
      label: '记释义',
      title: '记录当下的想法，在其他章节回看',
      matches: (s) => !!term(s),
      invoke: (anchor) => write(anchor),
    })
    c.onSelection({
      order: 16,
      label: '回看',
      title: '查看历次理解和关联代码',
      matches: (s) => !!term(s) && view.has(key(s)),
      invoke: (a) => view.lookup(key(a.exact), c.range(a)),
    })
    const manager = recordManager(c, {
      entries,
      actions,
      enabled: () => enabled,
      setEnabled: async (value) => {
        await storage.local.set({ [prefKey]: value })
        enabled = value
        refresh()
      },
    })
    uiUpdate = manager.refresh
    c.refresh(manager.refresh)
    c.command({
      id: 'review',
      label: '跨页回看',
      keywords: '单词 记释义 名词 解释 下划线 点线 跨页 术语',
      order: 1,
      run: manager.manage,
    })
  },
} satisfies Module
