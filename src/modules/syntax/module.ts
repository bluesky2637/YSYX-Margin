import type { Module } from '../../contracts'
import P from 'ysyx-prism'
import { detect } from './detect.js'
P.languages.riscv = {
  comment: /#.*|\/\/.*|\/\*[\s\S]*?\*\//,
  string: /"[^"\n]*"/,
  label: /^[\t ]*[\w.$]+(?=:)/m,
  keyword:
    /\b(?:lui|auipc|jalr?|j|b(?:eq|ne|lt|ge|gt|le)u?z?|l[bhw]u?|s[bhw]|(?:add|sub|and|or|xor|sll|srl|sra|sltu?)i?|mul(?:h|hsu|hu)?|(?:div|rem)u?|fence|ecall|ebreak|mret|ret|li|la|mv|nop|call|jr|not|neg|csr[rcsw]+i?)\b/i,
  variable: /\b(?:x(?:[12]?\d|3[01])|zero|ra|sp|gp|tp|fp|[ast]\d{1,2}|pc)\b/i,
  property: /\.[a-z_]\w*/i,
  number: /\b(?:0x[\da-f]+|\d+)\b/i,
  punctuation: /[(),:]/,
}
function tokens(text, lang) {
  if (text.length > 80000 || lang === 'plain') return [text]
  const name = lang === 'sv' ? 'verilog' : lang
  if (!Object.hasOwn(P.languages, name)) return [text]
  return P.tokenize(text, P.languages[name])
}
export default {
  id: 'syntax',
  label: '语法高亮',
  description: '本地识别语言并着色，停用后代码仍可复制',
  activate(c) {
    c.provide('syntax.tokens', { detect, tokens })
  },
} satisfies Module
