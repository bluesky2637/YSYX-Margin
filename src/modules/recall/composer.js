import { definitionWindow } from './window.js'
import { pictureNodes } from '../../data/writing.js'
import { el, btn } from '../../surfaces/dom.js'
import { key, term } from './terms.js'
import { stamp as timeLabel } from './timeline.js'
// Keep the selected occurrence for new entries and the original id for corrections.
export function composer(c, entries, enabled, remove) {
  return function write(anchor, existing = null) {
    const page = location.pathname
    if (existing?.deletedAt) return c.say('该记录已经移入回收站')
    if (!existing && !anchor) return
    const name = existing?.payload.word || term(anchor.exact)
    const context =
      existing?.payload.context ??
      ((anchor.prefix || '').slice(-34) + anchor.exact + (anchor.suffix || '').slice(0, 36)).trim()
    const prior = (entries().get(key(name)) || []).filter((n) => n.kind === 'recall')
    const p = c.panel(existing ? '修改这条理解' : prior.length ? '新增理解' : '记释义')
    el('strong', p, '', name)
    const source = existing?.anchor || anchor
    el(
      'small',
      p,
      '',
      existing
        ? '修改 ' +
            timeLabel(existing.createdAt ?? existing.contentAt ?? existing.updatedAt) +
            ' · ' +
            (source.title || existing.page)
        : '第 ' + (prior.length + 1) + ' 次 · ' + (source.title || page) + ' · 之前的记录会保留',
    )
    const quote = el('details', p, 'recall-source')
    el('summary', quote, '', '原文摘录')
    el('small', quote, '', context)
    const editor = c.use('writing')
    const previous = prior.length ? c.get(prior[0].id) : null
    if (!existing && prior.length) {
      const last = el('details', p, 'recall-source')
      el('summary', last, '', '查看上一次理解 · ' + timeLabel(prior[0].created))
      if (!editor.preview(last, previous)) el('p', last, '', prior[0].text)
    }
    const copy = !existing && prior.length && c.display().draft === 'copy'
    let warn = () => {}
    const input = editor.draft(p, {
      cls: 'recall-input',
      label: '记释义',
      record: existing || (copy ? previous : null),
      placeholder: '写下你现在的理解，或粘贴一张截图…',
      onChange: () => warn(),
      submit: () => save.click(),
      create: !existing,
      commit({ payload, asset }, target) {
        if (location.pathname !== page) throw Error('请回到原章节')
        if (!payload.text && !pictureNodes(payload.doc).length)
          throw Error('请先写下理解或插入图片')
        if (target) return c.update(target, { payload: { ...target.payload, ...payload } }, asset)
        if (!anchor || !c.range(anchor)) throw Error('请重新选择原文位置')
        const excerpt = (
          (anchor.prefix || '').slice(-34) +
          anchor.exact +
          (anchor.suffix || '').slice(0, 36)
        ).trim()
        return c.add({ word: term(anchor.exact), ...payload, context: excerpt }, { anchor }, asset)
      },
      saved(append) {
        c.say(
          append
            ? enabled()
              ? '已新增理解，点术语标记查看历次记录'
              : '已保存，可在「更多 → 跨页回看」显示点线'
            : '已修改这条理解',
        )
      },
    })
    c.use('dictionary.import')?.(p, name, input)
    if (!existing && prior.length) {
      const warning = el(
        'small',
        p,
        'recall-duplicate',
        '已有相同的释义。继续保存会新增一条独立记录。',
      )
      warn = () => {
        warning.hidden = !prior.some((item) => item.text.trim() === input.text().trim())
      }
      warn()
    }
    const canAppend = existing && anchor?.type === 'range' && key(name) === key(anchor.exact)
    const foot = el('div', p, 'definition-footer')
    const save = btn(
      foot,
      existing ? '保存修改' : prior.length ? '保存新理解' : '保存释义',
      () => input.save(),
      'Ctrl + Enter 保存',
      'primary',
    )
    if (canAppend) btn(foot, '另存为新理解', () => input.save(true), '在当前章节新增，保留原记录')
    if (!copy && !existing && prior.length)
      btn(foot, '带入上次内容', () => {
        if (input.busy() || (input.changed() && !confirm('用上次内容替换这份草稿？'))) return
        input.reset(previous)
        warn()
        input.focus()
      })
    if (existing)
      btn(foot, '删除这条', () => input.remove(remove), '保留同词的其他记录', 'recall-trash')
    const occurrence = anchor || (existing?.page === page ? existing.anchor : null)
    definitionWindow(c, p, occurrence ? c.range(occurrence) : null)
    input.focus()
  }
}
