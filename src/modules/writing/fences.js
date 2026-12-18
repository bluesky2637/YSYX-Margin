import { languages } from '../../data/languages.js'
const aliases = new Map(
  Object.entries({
    'c++': 'cpp',
    cxx: 'cpp',
    cc: 'cpp',
    systemverilog: 'sv',
    v: 'verilog',
    asm: 'riscv',
    'risc-v': 'riscv',
    s: 'riscv',
    sh: 'bash',
    shell: 'bash',
    make: 'makefile',
    py: 'python',
    txt: 'plain',
    text: 'plain',
  }),
)
export function canonical(tag = '') {
  const k = String(tag || '').toLowerCase()
  return aliases.get(k) || (Object.hasOwn(languages, k) ? k : 'auto')
}
export const typedOpener = /^(?:\x60{3,}|·{3,}|｀{3,}|~{3,})[\w+.\-]*[ \u3000]$/

export function opening(line) {
  const found = /^(\x60{3,}|｀{3,}|·{3,}|~{3,})[ \t\u00a0\u3000]*([\w+.-]*)$/.exec(line.trim())
  if (!found) return null
  return { fence: found[1], language: canonical(found[2]) }
}

// Only a standalone final line is a terminator. Remove its separator, never
// indentation or intentional blank lines belonging to the program.
export function closingLength(text, inline = false) {
  const start = text.lastIndexOf('\n') + 1
  const line = text.slice(start)
  if (/^(?:\x60{3,}|｀{3,}|·{3,}|~{3,})$/.test(line.trim())) return line.length + (start ? 1 : 0)
  // One-line shorthand is restricted to a fresh middle-dot + space opener.
  if (inline && !start)
    return /[ \t\u00a0\u3000]·{3,}[ \t\u00a0\u3000]*$/.exec(line)?.[0].length || 0
  return 0
}

// An IME can commit a whole paired line at once, without a separate space key.
export function pairedLine(line) {
  const trimmed = line.trim()
  if (!trimmed.startsWith('···') || !trimmed.endsWith('···')) return null
  const match = /^·{3,}([^·\n].*?)·{3,}$/.exec(trimmed)
  if (!match) return null
  const value = match[1]
  const tag = /^([\w+.-]+)[ \t\u3000]/.exec(value)
  const language = canonical(tag?.[1])
  return { language, text: (language === 'auto' ? value : value.slice(tag[0].length)).trim() }
}

// Let Tiptap parse Markdown. Translate only complete local pairs, leaving
// code examples inside Markdown fences and unfinished prose untouched.
export function pasteFences(source) {
  if (!/^[ \t\u3000]*(?:\x60{3}|~{3}|·{3}|｀{3})/m.test(source)) return null
  const lines = source.split(/\r?\n/)
  const out = []
  let changed = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const pair = pairedLine(line)
    if (pair) {
      out.push(fenced(pair.text, pair.language))
      changed = true
      continue
    }
    // Standard Markdown fences may also include titles or attributes.
    const ascii = /^[ \t]*(\x60{3,}|~{3,})/.exec(line)
    const start = ascii ? { fence: ascii[1] } : opening(line)
    if (!start) {
      out.push(line)
      continue
    }
    const marker = start.fence[0]
    const minimum = ascii ? start.fence.length : 3
    let j = i + 1
    while (j < lines.length) {
      const end = lines[j].trim()
      if (end[0] === marker && end.length >= minimum && end === marker.repeat(end.length)) break
      j++
    }
    if (j === lines.length) {
      out.push(lines.slice(i).join('\n'))
      break
    }
    out.push(
      ascii
        ? lines.slice(i, j + 1).join('\n')
        : fenced(lines.slice(i + 1, j).join('\n'), start.language),
    )
    changed = true
    i = j
  }
  return changed ? out.join('\n') : null
}
export function fenced(text, language) {
  const fence = '\x60'.repeat(
    [...text.matchAll(/\x60+/g)].reduce((n, m) => Math.max(n, m[0].length + 1), 3),
  )
  const tag = { auto: '', plain: 'text', sv: 'systemverilog', riscv: 'asm' }[language] ?? language
  return fence + tag + '\n' + text + '\n' + fence
}
