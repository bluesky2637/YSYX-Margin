import { markFields, previewMark } from '../../data/mark-style.js'
import { btn, el } from '../../surfaces/dom.js'
export const recallDisplay = {
  label: '跨页回看',
  order: 3,
  common: ['position', 'open', 'hue', 'pattern', 'weight', 'line', 'textMatch'],
  preview(root, prefs) {
    previewMark(root, prefs, 'MMIO · 我记录过这个术语')
  },
  help: '标题优先时，有标题就按标题找，没有标题才用划线原文。独立笔记只匹配标题，未命名时从「索引」打开。正文仅作展示，其他网站不显示文字笔记。',
  fields: {
    position: {
      label: '记释义面板',
      initial: 'follow',
      choices: { follow: '跟随选词', bottom: '固定在底部' },
    },
    draft: {
      label: '新增理解时',
      initial: 'empty',
      choices: { empty: '空白输入', copy: '带入上次内容' },
    },
    edit: { label: '浮窗修改入口', initial: 'yes', choices: { yes: '显示', no: '仅在管理页修改' } },
    open: { label: '打开方式', initial: 'both', choices: { both: '悬停或点击', click: '仅点击' } },
    ...markFields('#168977', 'dotted', 'soft', '释义'),
    order: { label: '时间顺序', initial: 'new', choices: { new: '最新在前', old: '最早在前' } },
    limit: {
      label: '默认展开',
      initial: 'all',
      choices: { all: '全部记录', one: '最近一条', three: '最近三条' },
    },
    context: {
      label: '原文摘录',
      initial: 'fold',
      choices: { fold: '按需展开', full: '直接显示', off: '隐藏' },
    },
    words: { label: '显示单词卡', initial: 'yes', choices: { yes: '开启', no: '关闭' } },
    text: { label: '显示文字笔记', initial: 'yes', choices: { yes: '开启', no: '关闭' } },
    textMatch: {
      label: '文字笔记匹配方式',
      initial: 'prefer',
      choices: {
        prefer: '标题优先，无标题用原文',
        title: '只按标题',
        selection: '只按划线原文',
        both: '标题和划线原文都匹配',
      },
    },
    code: { label: '显示关联代码', initial: 'yes', choices: { yes: '开启', no: '关闭' } },
  },
}
export function stamp(ms) {
  return new Date(ms).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
export function ordered(entries, prefs, expanded) {
  const max = expanded ? Infinity : { one: 1, three: 3 }[prefs.limit] || Infinity
  const items = entries.slice(0, max)
  return prefs.order === 'old' ? items.reverse() : items
}
export function timeline(root, entries, prefs, { preview, jump, actions, add, hide, range, fit }) {
  const list = el('div', root, 'recall-timeline')
  const numbers = new Map(
    entries
      .filter((n) => n.kind === 'recall')
      .reverse()
      .map((n, i) => [n.id, i + 1]),
  )
  if (add) {
    const bar = el('div', root, 'recall-add')
    root.insertBefore(bar, list)
    btn(
      bar,
      '＋ 新增理解',
      () => {
        hide()
        add(range)
      },
      '在当前章节另存一条，保留之前的全部理解',
      'recall-new',
    )
    el('small', bar, '', numbers.size + ' 次理解')
  }
  function draw(expanded) {
    list.replaceChildren()
    const shown = ordered(entries, prefs, expanded)
    for (const n of shown) {
      const item = el('section', list)
      const kind =
        n.kind === 'recall'
          ? '第 ' + numbers.get(n.id) + ' 次'
          : {
              vocabulary: '词卡',
              highlight: '关联代码',
              text: n.independent ? '独立笔记' : '笔记',
              image: '图片',
              code: '代码',
              ink: '手写',
            }[n.kind] || '记录'
      if (n.noteTitle && n.noteTitle !== n.word)
        el('strong', item, 'recall-note-title', n.noteTitle)
      const info = el(
        'small',
        item,
        'recall-meta',
        kind + ' · ' + stamp(n.created) + ' · ' + n.title,
      )
      info.title = n.page
      if ((n.text || n.kind !== 'highlight') && !preview?.(item, n))
        el('p', item, '', n.text || '暂无释义')
      if (n.codes)
        for (const code of n.codes) {
          const block = el('details', item, 'recall-code')
          el('summary', block, '', code.text.trim().split('\n')[0].slice(0, 72) || '代码块')
          el('pre', block, '', code.text.slice(0, 2000) + (code.text.length > 2000 ? '\n…' : ''))
          if (jump)
            btn(block, '打开代码卡', () => {
              hide()
              jump(code.id)
            })
          block.ontoggle = fit
        }
      if (n.context && prefs.context !== 'off') {
        const quote = el('details', item, 'recall-quote')
        el('summary', quote, '', '原文摘录')
        el('small', quote, '', n.context)
        quote.open = prefs.context === 'full'
        quote.ontoggle = fit
      }
      if (actions) actions(item, n, { range, hide })
      else {
        const a = el('a', item, '', '回原文 ↗')
        a.href = 'https://ysyx.oscc.cc' + n.page + '#ysyx-note-' + encodeURIComponent(n.id)
        a.target = '_blank'
        a.rel = 'noreferrer noopener'
      }
    }
    if (shown.length < entries.length)
      btn(list, '查看全部 ' + entries.length + ' 条', () => {
        draw(true)
        fit()
      })
  }
  draw(false)
}
