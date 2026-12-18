import { send } from '../../data/store.js'
import { el, btn, select } from '../../surfaces/dom.js'
import { term } from './lexicon.js'
import { meanings, newLines, pronunciation } from './meanings.js'

export function offlineLookup(c) {
  async function lookup(word) {
    let result = null
    let failed = false
    try {
      result = await send({ op: 'vocabulary.lookup', word })
    } catch {
      failed = true
    }
    return { ...meanings(word, result, c.display().definition), failed }
  }

  // The draft owns the document, its assets, undo history and the final save.
  async function attach(panel, raw, field, onImport) {
    const word = term(raw)
    if (!word) return
    const box = el('div', panel, 'lex-import')
    const row = el('div', box, 'lex-import-head')
    const status = el('span', row, '', '正在查本地词典…')
    const { options, phonetic, lemma, failed } = await lookup(word)
    if (!box.isConnected || !c.active()) return
    if (!options.length) {
      status.textContent = failed ? '离线词库读取失败，可手动填写' : '离线词库未收录，可手动填写'
      return
    }
    row.replaceChildren()
    const preview = el('div', box, 'lex-sense')
    let index = Math.max(
      0,
      options.findIndex((v) => newLines(field.text(), v.text)),
    )
    function show(value) {
      index = Number(value)
      preview.textContent = options[index].text
    }
    if (options.length > 1) {
      const menu = select(
        row,
        options.map((v, i) => [String(i), v.source]),
        String(index),
        show,
      )
      menu.setAttribute('aria-label', '释义来源')
    } else el('strong', row, '', options[0].source)
    show(index)
    const info = pronunciation({ phonetic, lemma })
    if (info) el('span', row, 'lex-phonetic', info)
    btn(
      row,
      '导入释义',
      () => {
        const text = newLines(field.text(), options[index].text)
        if (!text) return c.say('这条释义已经在正文里了')
        if (!field.appendText(text)) return c.say('请完成当前输入后再试')
        onImport?.({ phonetic, lemma })
      },
      '追加到草稿末尾，保留原有笔记和图片',
      'lex-insert',
    )
  }
  return { lookup, attach }
}
