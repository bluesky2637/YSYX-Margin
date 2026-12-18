import { gloss } from './lexicon.js'

export function meanings(word, result, preference) {
  const { phonetic = '', lemma = '', translation = '' } = result || {}
  const course = gloss(word) || (lemma && gloss(lemma))
  const technical = course || translation.match(/^\[计\]\s*([^\n]+)/m)?.[1]?.trim()
  const options = []
  if (technical) options.push({ source: course ? '讲义术语' : 'ECDICT · 计算机', text: technical })
  if (translation && translation !== technical)
    options.push({ source: 'ECDICT', text: translation })
  if (preference === 'general') options.reverse()
  return { phonetic, lemma, options }
}

export function pronunciation({ phonetic, lemma }) {
  return [phonetic && '/' + phonetic + '/', lemma && '原形 ' + lemma].filter(Boolean).join(' · ')
}

// Re-importing a definition must not duplicate it, even across separate Tiptap paragraphs.
export function newLines(current, text) {
  const lines = new Set(current.split('\n').map((line) => line.trim()))
  return [
    ...new Set(text.split('\n').filter((line) => line.trim() && !lines.has(line.trim()))),
  ].join('\n')
}
