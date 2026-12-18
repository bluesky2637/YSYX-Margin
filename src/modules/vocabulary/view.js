import { pronunciation } from './meanings.js'
import { markFields, previewMark } from '../../data/mark-style.js'
import { el, btn } from '../../surfaces/dom.js'

export const wordDisplay = {
  label: '英语词卡',
  order: 1,
  common: ['hue', 'pattern', 'weight', 'line', 'definition', 'context'],
  help: '新词卡自动导入离线释义。修改偏好只影响之后创建的词卡。词卡标记用于新建词卡的选词位置和仅有词卡的术语。',
  fields: {
    ...markFields('#4774bf', 'solid', 'medium', '词卡标记'),
    definition: {
      label: '新词卡释义',
      initial: 'technical',
      choices: { technical: '讲义术语优先', general: '英汉词典优先', manual: '手动填写' },
    },
    wordSize: {
      label: '单词字号',
      initial: '20',
      choices: { 16: '16 px', 18: '18 px', 20: '20 px', 22: '22 px', 24: '24 px' },
    },
    meaningSize: {
      label: '释义字号',
      initial: '14',
      choices: { 12: '12 px', 13: '13 px', 14: '14 px', 16: '16 px', 18: '18 px' },
    },
    context: {
      label: '原文例句',
      initial: 'off',
      choices: { fold: '点开看', line: '一行预览', full: '完整显示', off: '不显示' },
    },
    contextSize: {
      label: '原文字号',
      initial: '10',
      choices: { 10: '10 px', 11: '11 px', 12: '12 px', 13: '13 px' },
    },
    actions: {
      label: '编辑与复习',
      initial: 'more',
      choices: { more: '收进 ⋯', always: '一直显示' },
    },
  },
  preview(parent, prefs, live) {
    previewMark(parent, prefs, 'itrace · 词卡标记')
    renderWord(
      parent,
      {
        word: 'itrace',
        text: '指令跟踪',
        context: '每执行一条指令，itrace 都会记录对应的 PC、机器码和反汇编结果。',
      },
      prefs,
      live.has('speech') ? () => {} : null,
      () => {},
    )
  },
}
export function renderWord(
  parent,
  { word, text, context, doc, phonetic, lemma },
  prefs,
  speak,
  edit,
  lookup = null,
  preview = null,
) {
  const box = el('div', parent, 'lex')
  const head = el('div', box, 'lex-head')
  const term = el('strong', head, '', word)
  term.lang = 'en'
  term.style.fontSize = prefs.wordSize + 'px'
  if (speak) {
    const voices = el('div', head, 'lex-voices')
    for (const [region, locale] of [
      ['美', 'en-US'],
      ['英', 'en-GB'],
    ]) {
      const b = btn(voices, '▶ ' + region, () => speak(word, locale), region + '式发音')
      b.setAttribute('aria-label', region + '式发音')
    }
  }
  const info = pronunciation({ phonetic, lemma })
  if (info) el('div', box, 'lex-phonetic', info)
  const line = el('div', box, 'lex-line')
  const meaning = btn(line, text || '点此填写释义', edit, '编辑释义', 'lex-meaning')
  if ((text || doc?.content?.some((n) => n.type === 'image')) && preview) {
    meaning.textContent = ''
    preview(meaning)
  }
  meaning.style.fontSize = prefs.meaningSize + 'px'
  const opts = el('div', line, 'lex-options')
  el('span', opts, 'lex-meta').dataset.cardMeta = ''
  lookup?.(opts)
  if (context && context !== word && prefs.context !== 'off') {
    const snippet = el('small', box, 'lex-context', context)
    snippet.style.fontSize = prefs.contextSize + 'px'
    const toggle = btn(opts, '原文', () => show(!expanded), '查看或收起原文')
    let expanded
    function show(value) {
      expanded = value
      snippet.hidden = !value && prefs.context !== 'line'
      snippet.classList.toggle('one-line', !value)
      toggle.setAttribute('aria-expanded', String(value))
      toggle.textContent = value ? '收起原文' : '原文'
    }
    show(prefs.context === 'full')
  }
  const tools = el('div', box, 'lex-actions')
  tools.hidden = prefs.actions === 'more'
  if (tools.hidden) {
    const more = btn(
      opts,
      '⋯',
      () => {
        tools.hidden = !tools.hidden
        more.setAttribute('aria-expanded', String(!tools.hidden))
      },
      '词卡操作',
      'lex-more',
    )
    more.setAttribute('aria-label', '词卡操作')
    more.setAttribute('aria-expanded', 'false')
  }
  btn(tools, '编辑', edit)
  if (text) {
    const cover = btn(
      tools,
      '遮住释义',
      () => {
        meaning.hidden = !meaning.hidden
        cover.textContent = meaning.hidden ? '查看释义' : '遮住释义'
      },
      '切换释义可见性',
    )
  }
}
