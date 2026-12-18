import { InputRule, PasteRule } from '@tiptap/core'
import { mountGuide } from './guide.js'
import { el } from '../../surfaces/dom.js'
import { leavePicture } from './image-layout.js'
import { pasteFences } from './fences.js'
import { fromMarkdown, validateDoc, richKit } from './schema.js'

const switchFor = (label) => ({ label, initial: 'on', choices: { on: '开启', off: '关闭' } })
export function markdownPreferences(prefs) {
  return prefs.master === 'off'
    ? { ...prefs, headings: 'off', shortcuts: 'off', automatic: 'off', paste: 'off' }
    : prefs
}
export const markdownDisplay = {
  label: 'Markdown 快捷键',
  order: 2.5,
  common: ['master', 'headings', 'automatic', 'paste'],
  previewAfter: true,
  helpView(root) {
    const info = el('details', root, 'md-more-help')
    el('summary', info, '', '查看 Markdown 语法手册')
    info.ontoggle = () => {
      if (info.open && !info.querySelector('.md-book')) mountGuide(info)
    }
  },
  disabled: (id, prefs) =>
    id !== 'master' &&
    (prefs.master === 'off' ||
      (prefs.automatic === 'off' && ['blocks', 'inline', 'fences'].includes(id))),
  fields: {
    master: switchFor('Markdown 总开关'),
    headings: {
      label: '标题快捷键',
      initial: 'both',
      choices: { both: 'Ctrl 或 Ctrl + Alt', alt: '仅 Ctrl + Alt', off: '关闭' },
    },
    shortcuts: switchFor('格式与列表快捷键'),
    automatic: switchFor('输入时自动排版'),
    blocks: switchFor('标题、列表、引用和分隔线'),
    inline: switchFor('加粗、斜体、高亮等行内格式'),
    fences: switchFor('输入代码围栏'),
    paste: {
      label: '粘贴 Markdown',
      initial: 'smart',
      choices: { smart: '识别常用语法', fences: '仅识别含代码围栏的文本', off: '关闭' },
    },
  },
  help: '浏览器可能优先使用 Ctrl + 数字切换标签或缩放。此时请用 Ctrl + Alt + 数字。输入、粘贴、键盘快捷键分别控制，关闭后工具栏仍然可用。',
  preview(root, prefs) {
    if (prefs.master === 'off') {
      el('span', root, '', '快捷键与语法转换已暂停。工具栏仍可用，重新开启会恢复原来的选项。')
      return
    }
    const list = el('div', root, 'md-guide')
    const row = (label, value) => {
      el('span', list, '', label)
      el('code', list, '', value)
    }
    if (prefs.headings !== 'off') row('标题 1～6 / 正文', 'Ctrl + Alt + 1～6 / 0')
    if (prefs.headings === 'both') row('也可尝试', 'Ctrl + 1～6 / 0')
    if (prefs.shortcuts === 'on') {
      row('粗体 / 斜体 / 下划线', 'Ctrl + B / I / U')
      row('行内代码 / 清除格式', 'Ctrl + E / \\')
      row('引用 / 代码块', 'Ctrl + Shift + Q / K')
      row('有序 / 无序 / 待办', 'Ctrl + Shift + 7 / 8 / 9')
      row('删除线 / 高亮', 'Ctrl + Shift + S / H')
      row('从图旁到图下', 'Alt + Enter')
    }
    if (prefs.automatic === 'on') {
      if (prefs.blocks === 'on') {
        row('行首输入后按空格', '# … ######   >   -   1.')
        row('待办 / 已完成', '[ ] 空格   [x] 空格')
      }
      if (prefs.inline === 'on') row('行内格式', '**粗体** *斜体* ==高亮==')
      if (prefs.fences === 'on') row('进入 / 退出代码', '···c ↵   /   ··· ↵')
    }
    if (!list.childElementCount) list.remove()
  },
}
export const enabled = (prefs, group) => prefs.automatic !== 'off' && prefs[group] !== 'off'

// Textblock rules normally replace all attributes. Carry a diagram's
// explicitly requested break through a Markdown heading or code fence.
export function inputWhen(rule, active) {
  return new InputRule({
    ...rule,
    handler: (ctx) => {
      if (!active()) return null
      const start = ctx.state.selection.$from
      const result = rule.handler(ctx)
      if (start.parent.attrs.belowPicture && result !== null) {
        const tr = ctx.state.tr
        const next = tr.doc.nodeAt(start.before())
        if (next?.isTextblock && next.type !== start.parent.type && 'belowPicture' in next.attrs)
          tr.setNodeAttribute(start.before(), 'belowPicture', true)
      }
      return result
    },
  })
}
// Delegate matching, conversion and undo to the official extensions. Check
// the current preference when the rule matches, without replacing the editor.
export function typingExtensions(read) {
  function gated(ext) {
    if (ext.name === 'starterKit')
      return ext.extend({
        addExtensions() {
          return this.parent().map(gated)
        },
      })
    const inline = ext.type === 'mark'
    if (
      !inline &&
      ![
        'heading',
        'bulletList',
        'orderedList',
        'blockquote',
        'horizontalRule',
        'taskItem',
      ].includes(ext.name)
    )
      return ext
    return ext.extend({
      addInputRules() {
        return (this.parent?.() || []).map((rule) =>
          inputWhen(rule, () => enabled(read(), inline ? 'inline' : 'blocks')),
        )
      },
      addPasteRules() {
        return (this.parent?.() || []).map(
          (rule) =>
            new PasteRule({
              ...rule,
              handler: (ctx) => (read().paste === 'smart' ? rule.handler(ctx) : null),
            }),
        )
      },
    })
  }
  return richKit.map(gated)
}

export function levelCommand(editor, level) {
  if (editor.isActive('codeBlock')) return false
  return level ? editor.commands.setHeading({ level }) : editor.commands.setParagraph()
}
export function headingMenu(parent, getEditor) {
  const menu = el('select', parent, 'write-heading')
  menu.setAttribute('aria-label', '段落格式')
  menu.title = '切换标题或正文'
  for (let i = 0; i <= 6; i++) el('option', menu, '', i ? '标题 ' + i : '正文').value = String(i)
  menu.onchange = () => {
    const editor = getEditor()
    if (!editor || editor.isDestroyed) return
    levelCommand(editor, Number(menu.value))
    editor.view.focus()
  }
  return menu
}

// Only rich-text editor keydowns reach this handler. Leave IME, AltGr and
// browser commands outside the editor alone. Never turn code into headings.
export function markdownKey(editor, e, prefs) {
  if (e.isComposing || e.defaultPrevented || e.getModifierState?.('AltGraph')) return false
  if (!e.ctrlKey && !e.metaKey) {
    if (
      e.altKey &&
      !e.shiftKey &&
      e.key === 'Enter' &&
      prefs.shortcuts !== 'off' &&
      leavePicture(editor)
    ) {
      e.preventDefault()
      return true
    }
    return false
  }
  const key = e.code || e.key
  const digit = /^(?:Digit|Numpad)?([0-6])$/.exec(key)
  if (digit && !e.shiftKey) {
    // Returning true skips Tiptap's lower-priority Mod-Alt bindings.
    if (prefs.headings === 'off' || (!e.altKey && prefs.headings === 'alt')) return true
    e.preventDefault()
    levelCommand(editor, Number(digit[1]))
    return true
  }
  const command =
    !e.altKey && e.shiftKey
      ? {
          KeyK: 'toggleCodeBlock',
          KeyQ: 'toggleBlockquote',
          BracketLeft: 'toggleOrderedList',
          BracketRight: 'toggleBulletList',
          Backquote: 'toggleCode',
        }[key]
      : null
  const clear = !e.shiftKey && !e.altKey && key === 'Backslash'
  const standard = e.altKey
    ? key === 'KeyC'
    : e.shiftKey
      ? /^(Digit[789]|Key[BHS])$/.test(key)
      : /^Key[BIEU]$/.test(key)
  if (!command && !clear && !standard) return false
  if (
    prefs.shortcuts === 'off' ||
    (editor.isActive('codeBlock') && command !== 'toggleCodeBlock' && !(e.altKey && key === 'KeyC'))
  ) {
    e.preventDefault()
    return true
  }
  if (standard) return false
  e.preventDefault()
  if (clear) editor.chain().unsetAllMarks().clearNodes().run()
  else editor.commands[command]()
  return true
}

// Leave plain code, URLs, unsupported links, partial fences and ordinary
// clipboard text to the normal paste pipeline. Never fetch an image URL.
const containsCode = (nodes) =>
  nodes.some((n) => n.type === 'codeBlock' || (n.content && containsCode(n.content)))
export const looksTable = (text) =>
  /^ *[^\n]*\|[^\n]*\r?\n[ \t]*\|?[ \t]*:?-+:?[ \t]*\|[ \t:|-]*$/m.test(text)
export function markdownPaste(text, mode = 'smart') {
  if (mode === 'off' || !text) return null
  const richEmphasis = /^(?:\*{2,3}|_{2,3})(?=\S).+(?:\*{2,3}|_{2,3})/m.test(text)
  const fenced = pasteFences(text)
  if (
    !fenced &&
    (mode === 'fences' ||
      (!richEmphasis &&
        !looksTable(text) &&
        !/(?:^|\s)\[[^\]\n]+\](?:\(|\[)|^.+\r?\n(?:={2,}|-{2,})\s*$/m.test(text) &&
        !/^ {0,3}(?:#{1,6}\s+|>\s+|[-+*]\s+|\d+[.)]\s+|---\s*$)/m.test(text)))
  )
    return null
  if (
    !fenced &&
    /^\s*(?:\x60{3}|~{3}|·{3}|｀{3}|\/\*|\*\/|#\s*(?:include|define|ifdef|ifndef|endif)\b)/m.test(
      text,
    )
  )
    return null
  try {
    const body = fromMarkdown(fenced ?? text)
    if (!body?.length || (fenced && !containsCode(body))) return null
    if (body.at(-1).type === 'codeBlock') body.push({ type: 'paragraph' })
    validateDoc({ type: 'doc', content: body })
    return body
  } catch {
    return null
  }
}
