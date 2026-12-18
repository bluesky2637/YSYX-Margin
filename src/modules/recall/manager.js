import { btn, el } from '../../surfaces/dom.js'
import { stamp as timeLabel } from './timeline.js'
export function recordManager(c, { entries, actions, enabled, setEnabled }) {
  let current = null
  function manage() {
    const p = c.panel('跨页回看')
    const line = el('label', p, 'recall-toggle'),
      on = el('input', line)
    on.type = 'checkbox'
    on.checked = enabled()
    on.setAttribute('aria-label', '显示术语点线')
    line.append('在各篇讲义显示术语标记')
    current = () => {
      if (!p.isConnected) {
        current = null
        return
      }
      on.checked = enabled()
      draw()
    }
    on.onchange = async () => {
      await setEnabled(on.checked)
    }
    el(
      'small',
      p,
      '',
      '双击页边可写独立笔记，命名后按标题匹配。未命名的笔记在「索引」里。选中原文可以记释义或点「＋文字」。其他网站只显示词卡和释义。',
    )
    btn(p, '回看设置', () => c.openDisplay())
    const search = el('input', p)
    search.type = 'search'
    search.placeholder = '查术语、我的理解或出处'
    const list = el('div', p)
    function draw() {
      list.replaceChildren()
      const q = search.value.trim().toLowerCase()
      const found = [...entries().values()]
        .flat()
        .filter((n) => [n.word, n.noteTitle, n.text, n.title].join(' ').toLowerCase().includes(q))
        .sort((a, b) =>
          c.display().order === 'old' ? a.created - b.created : b.created - a.created,
        )
      el('small', list, '', found.length + ' 条记录')
      for (const n of found) {
        const item = el('div', list, 'recall-item')
        el(
          'strong',
          item,
          '',
          n.noteTitle && n.noteTitle !== n.word ? n.word + ' · ' + n.noteTitle : n.word,
        )
        el('small', item, '', timeLabel(n.created) + ' · ' + n.title)
        el('p', item, '', (n.text || n.codes?.[0]?.text || '').slice(0, 250))
        actions.render(item, n, { manager: true })
      }
    }
    search.oninput = draw
    draw()
  }
  return { manage, refresh: () => current?.() }
}
