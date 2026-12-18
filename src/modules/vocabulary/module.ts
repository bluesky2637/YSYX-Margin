import type { Module, Entry } from '../../contracts'
import { btn } from '../../surfaces/dom.js'
import { offlineLookup } from './import.js'
import { term, shortContext } from './lexicon.js'
import styles from './style.css'
import { wordDisplay, renderWord } from './view.js'
export default {
  requires: ['writing'],
  styles,
  display: wordDisplay,
  id: 'vocabulary',
  paperWidthLabel: '单词卡',
  journal: (n, prefs, descriptor) => ({
    ...descriptor('writing')?.journal?.(n, prefs),
    title: n.payload.word,
    text: n.payload.text,
    context: prefs('vocabulary').context === 'off' ? n.payload.word : n.payload.context,
  }),
  label: '英语单词卡',
  description: '选中英文一键导入离线词典释义，支持编辑和复习',
  optional: ['highlight', 'speech', 'cambridge'],
  validate: (p) =>
    typeof p.word === 'string' &&
    !!p.word &&
    term(p.word) === p.word &&
    typeof p.text === 'string' &&
    typeof p.context === 'string',
  summary: (p) => p.word + ' · ' + p.text,
  activate(c) {
    const editor = c.use('writing')!
    const local = offlineLookup(c)
    async function seedWord(word: string, auto = true) {
      const result = auto ? await local.lookup(word) : null
      const text = result?.options[0]?.text || ''
      const meta = result ? { phonetic: result.phonetic, lemma: result.lemma } : {}
      const warning =
        auto && !text
          ? result?.failed
            ? '词库读取失败，可从下划线或索引打开词卡填写'
            : '词库未收录，可从下划线或索引打开词卡填写'
          : ''
      return { fields: { ...meta, ...editor.seed(text, '', true) }, warning }
    }
    function empty(n: Entry) {
      return (
        !n.payload.text &&
        !n.assetIds.length &&
        n.payload.doc.content.every((node) => node.type === 'paragraph' && !node.content?.length)
      )
    }
    async function fill(n: Entry) {
      const { fields, warning } = await seedWord(n.payload.word)
      const current = c.get(n.id)
      if (!c.active() || !current || current.deletedAt || current.page !== location.pathname) return
      if (warning) return c.say(warning)
      if (current.revision !== n.revision || !empty(current)) return c.say('词卡已变化，请重新查看')
      await c.update(current, { payload: { ...current.payload, ...fields } })
    }
    c.provide('dictionary.import', local.attach)
    c.provide('mark.vocabulary', c.display)
    c.onSelection({
      label: '＋单词',
      markRole: 'vocabulary',
      title: '创建英语单词卡，自动填入离线释义',
      matches: (s) => !!term(s),
      async run(mark: Entry) {
        const a = mark.anchor
        if (a.type !== 'range') return
        const word = term(a.exact)
        if (!word) return
        const existing = c
          .data()
          .find(
            (n) =>
              n.page === location.pathname &&
              !n.deletedAt &&
              n.kind === 'vocabulary' &&
              n.payload.word === word &&
              Array.isArray(n.extensions.relatedIds) &&
              n.extensions.relatedIds.includes(mark.id),
          )
        if (existing) {
          c.jump(existing.id)
          return
        }
        const context = shortContext(a)
        const auto = c.display().definition !== 'manual'
        const { fields, warning } = await seedWord(word, auto)
        const current = c.get(mark.id)
        if (!c.active() || location.pathname !== mark.page || !current || current.deletedAt) return
        await c.add({ word, context, ...fields }, c.place(c.pointFor(current), 288))
        if (warning) c.say(warning)
      },
    })
    function editWord(n: Entry, range?: Range) {
      if (!n || n.deletedAt) return c.say('词卡已移除')
      const panel = c.panel('编辑释义 · ' + n.payload.word)
      let details = {}
      const field = editor.draft(panel, {
        cls: 'word-draft',
        label: '单词释义',
        record: n,
        placeholder: '填写中文释义、例句或记忆提示',
        submit: () => save.click(),
        commit: ({ payload, asset }, target) =>
          c.update(target, { payload: { ...target.payload, ...details, ...payload } }, asset),
      })
      local.attach(panel, n.payload.word, field, (next) => {
        details = next
      })
      const save = btn(panel, '保存释义', () => field.save(), 'Ctrl + Enter 保存', 'primary')
      c.use('review.panel')?.(panel, range || (n.page === location.pathname ? c.block(n) : null))
      field.focus()
    }
    c.provide('vocabulary.edit', editWord)
    c.card({
      width: 288,
      minWidth: 166,
      ownEdit: true,
      keepEmpty: true,
      edit: (n) => editWord(n),
      render(body, n, a) {
        const lookup = c.use('dictionary.lookup')
        renderWord(
          body,
          n.payload,
          c.display(),
          c.use('speech.english'),
          a.edit,
          (node) => {
            if (empty(n)) btn(node, '一键导入', () => fill(n), '用离线释义填入空词卡', 'lex-fill')
            btn(node, '词典', a.edit, '查看并导入离线释义', 'lex-dictionary')
            lookup?.(node, n)
          },
          (target) => editor.preview(target, n),
        )
      },
    })
  },
} satisfies Module
