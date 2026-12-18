import { draftActions } from './draft.js'
import type { ModuleContext, Writer, Entry } from '../../contracts'
import { headerBottom } from '../../sites/ysyx/site.js'
import { el, btn, protectUnsaved } from '../../surfaces/dom.js'
import { richSeed, richSource, tabularText } from './clipboard.js'
import { looksTable, markdownPreferences } from './markdown.js'
import { pasteFences } from './fences.js'
import { lineField, seed } from './fields.js'
import { editTitle } from '../../surfaces/title-editor.js'
import { preview } from './schema.js'
import { writingController } from './controller.js'

// The two layouts supply containers only. Both use the same live document,
// focus, preference, and durability paths, including when space is disabled.
export function writingMounts(c: ModuleContext) {
  const mounted = new Set<Writer>()
  const margins = new Map<string, Writer>()
  let markdown = markdownPreferences(c.display('markdown'))
  c.refresh(() => {
    markdown = markdownPreferences(c.display('markdown'))
  })
  const ports = {
    markdown: () => markdown,
    read: c.asset,
    write: c.update,
    lookup: c.get,
    continueCopy: (copy: Entry) => {
      if (!c.active() || c.busy()) return
      if (copy.kind === 'space') void c.use('regions')?.write(copy.id)
      else margins.get(copy.id)?.focus('end')
    },
    notify: c.say,
    busy: c.busy,
    syntax: c.use('syntax.tokens'),
    complete: c.use('editor.completion'),
    header: () => c.use('workspace')?.headerBottom() ?? headerBottom(),
    toggleTheme: () =>
      c.setDisplay({ codeTheme: c.display().codeTheme === 'dark' ? 'light' : 'dark' }),
  }
  function mount(host: { sheet: HTMLElement; tail: HTMLElement }) {
    const writer = writingController(ports, host)
    mounted.add(writer)
    return {
      ...writer,
      dispose() {
        mounted.delete(writer)
        writer.dispose()
      },
    }
  }
  function margin(body: HTMLElement, n: Entry) {
    const tools = el('div', body, 'margin-write-tools')
    const title = btn(
      tools,
      n.payload.title || '标题',
      async () => {
        if (!(await c.finishEdit())) return
        const base = c.get(n.id)
        editTitle(c, {
          label: '笔记标题',
          value: base.payload.title || '',
          limit: 80,
          placeholder: '标题或问题',
          hint:
            base.anchor.type === 'page'
              ? '独立笔记只按标题匹配讲义。回车或点外面保存，留空可从「索引」找回。'
              : '回车或点外面保存，清空可移除标题。跨页匹配方式可在「跨页回看」设置。',
          save: async (value) => {
            if (!(await c.finishEdit())) return false
            const latest = c.get(n.id)
            if (!latest || latest.deletedAt) throw Error('这条笔记已不在当前页')
            if ((latest.payload.title || '') !== (base.payload.title || ''))
              throw Error('标题已在别处更改，请先核对')
            await c.update(latest, { payload: { ...latest.payload, title: value.trim() } })
            return true
          },
        })
      },
      '修改标题',
      'write-title',
    )
    const sheet = el('div', body)
    const tail = el('div', body, 'margin-write-tail')
    const writer = mount({ sheet, tail })
    writer.tools(tools)
    btn(tail, '收起', () => c.setFold(n.id, true), '保存并收起页边笔记', 'margin-write-fold')
    margins.set(n.id, writer)
    writer.sync(n)
    return {
      canDiscard: writer.canDiscard,
      sync(next: Entry) {
        title.textContent = next.payload.title || '标题'
        writer.sync(next)
      },
      dispose() {
        margins.delete(n.id)
        writer.dispose()
      },
    }
  }
  const pending = () => [...mounted].filter((w) => w.dirty())
  async function flush() {
    return (await Promise.all(pending().map((w) => w.flush()))).every(Boolean)
  }
  c.scope.add(protectUnsaved(() => pending().length > 0, flush))
  c.scope.on(window, 'pagehide', flush)
  c.scope.on(document, 'visibilitychange', () => {
    if (document.hidden) flush()
  })
  function draft(panel: HTMLElement, options: any) {
    const box = el('div', panel, 'writing-draft ' + options.cls)
    const tools = el('div', box, 'margin-write-tools')
    const writer = writingController(ports, {
      sheet: el('div', box),
      tail: el('div', box),
      draft: options,
    })
    writer.tools(tools)
    const reset = (value?: Entry) => writer.reset(value || { payload: seed(), assetIds: [] })
    reset(options.record)
    c.onDismiss(writer.dispose)
    return {
      text: writer.text,
      appendText: writer.appendText,
      focus: writer.focus,
      ...draftActions(c, box, writer, options),
      reset,
      changed: writer.changed,
    }
  }
  return {
    mount,
    flush,
    dirty: () => pending().length > 0,
    margin,
    richSeed: (text: string, html: string) =>
      richSeed(html) ?? seed(text, '', false, markdown.paste),
    richPaste: (text: string, html: string) =>
      richSource(html) || (markdown.paste === 'smart' && (looksTable(text) || !!tabularText(text))),
    seed: (text = '', lang = '', plain = false) => seed(text, lang, plain, markdown.paste),
    pasteFences: (text) => (markdown.paste === 'off' ? null : pasteFences(text)),
    draft,
    preview: (target: HTMLElement, n: Entry) => preview(target, n, c.asset),
    line: (parent: HTMLElement, value: string, options: any) =>
      lineField(c, parent, value, options),
    focus: (id: string, position?: 'start' | 'end') => margins.get(id)?.focus(position),
  }
}
