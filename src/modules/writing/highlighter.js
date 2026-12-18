import { createLowlight } from 'lowlight'
import cLang from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'
import verilog from 'highlight.js/lib/languages/verilog'
import bash from 'highlight.js/lib/languages/bash'
import python from 'highlight.js/lib/languages/python'
import makefile from 'highlight.js/lib/languages/makefile'
import { languages } from '../../data/languages.js'
import { canonical } from './fences.js'

let grammars
export function highlighter(syntax) {
  grammars ??= createLowlight({ c: cLang, cpp, verilog, bash, python, makefile })
  // Share the extension's RISC-V grammar with the card renderer.
  function riscv(t) {
    if (typeof t === 'string') return { type: 'text', value: t }
    if (Array.isArray(t)) return { children: t.map(riscv) }
    return { properties: { className: ['hljs-' + t.type] }, children: [riscv(t.content)] }
  }
  const cache = new Map()
  function highlight(tag, text) {
    if (!syntax || !text || text.length > 80000) return { children: [] }
    let lang = canonical(tag)
    if (lang === 'auto') lang = syntax.detect(text)
    if (
      lang === 'plain' &&
      tag !== 'plain' &&
      /\b(int|void|char|return|static|if|while)\b/.test(text)
    )
      lang = 'c'
    if (lang === 'plain') return { children: [] }
    const key = lang + '\0' + text
    if (cache.has(key)) return cache.get(key)
    try {
      const result =
        lang === 'riscv'
          ? riscv(syntax.tokens(text, lang))
          : grammars.highlight(lang === 'sv' ? 'verilog' : lang, text)
      if (cache.size >= 12) cache.delete(cache.keys().next().value)
      cache.set(key, result)
      return result
    } catch {
      return { children: [] }
    }
  }
  return {
    listLanguages: () => Object.keys(languages),
    highlight,
    highlightAuto: (text) => highlight('auto', text),
  }
}
