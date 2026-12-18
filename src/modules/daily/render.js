import { rule } from '../../data/mark-style.js'
const html = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const md = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/[\\`*_\[\]~#|!]/g, '\\$&')
const inline = (s) =>
  html(s).replace(/\*\*([^*\n]+)\*\*|==([^=\n]+)==|\x60([^\x60\n]+)\x60/g, (_, b, h, c) =>
    b ? '<b>' + b + '</b>' : h ? '<mark>' + h + '</mark>' : '<code>' + c + '</code>',
  )
function source(row, tokens) {
  try {
    const paint = (t) =>
      typeof t === 'string'
        ? html(t)
        : Array.isArray(t)
          ? t.map(paint).join('')
          : '<span class="tok ' + html(t.type) + '">' + paint(t.content) + '</span>'
    if (tokens) return paint(tokens(row.text, row.language))
  } catch {}
  return html(row.text)
}
function content(r, tokens) {
  if (r.error) return '<p class="error">' + html(r.error) + '</p>'
  if (r.rich) return r.rich(r.images, (row) => source(row, tokens), r.detect).html
  if (r.format === 'code') return '<pre><code>' + source(r, tokens) + '</code></pre>'
  if (r.path)
    return (
      '<a class="art" href="' +
      r.path +
      '"><img alt="' +
      html(r.title || r.label) +
      '" src="' +
      r.path +
      '"></a>'
    )
  if (r.format === 'highlight' && rule(r.appearance))
    return '<p><span style="' + rule(r.appearance) + '">' + html(r.text) + '</span></p>'
  if (r.format === 'highlight')
    return '<p><mark class="shade' + html(r.shade) + '">' + html(r.text) + '</mark></p>'
  return '<p>' + inline(r.text) + '</p>'
}
function card(r, tokens) {
  return (
    '<article id="n' +
    r.num +
    '"><header><span>' +
    r.num +
    '　' +
    html(r.label) +
    '</span><time>' +
    r.time +
    '</time>' +
    (r.language ? '<small>' + html(r.language) + '</small>' : '') +
    (r.status ? '<small>' + html(r.status) + '</small>' : '') +
    (r.conflict ? '<small>冲突副本</small>' : '') +
    '<a href="' +
    html(r.source) +
    '">回原文 ↗</a></header>' +
    (r.title ? '<h3>' + html(r.title) + '</h3>' : '') +
    (r.quote ? '<blockquote>' + html(r.quote) + '</blockquote>' : '') +
    content(r, tokens) +
    (r.peers.length || r.format === 'code'
      ? '<footer>' +
        (r.format === 'code' ? '<a href="' + r.path + '">源码文件 ↗</a>' : '') +
        r.peers.map((x) => '<a href="#n' + x + '">关联 ' + x + '</a>').join('') +
        '</footer>'
      : '') +
    '</article>'
  )
}
export function webpage(book, css, tokens) {
  const menu = book.pages
    .map(
      (p, i) =>
        '<a href="#p' + i + '">' + html(p.title) + ' <small>' + p.items.length + '</small></a>',
    )
    .join('')
  const groups = book.pages
    .map(
      (p, i) =>
        '<section id="p' +
        i +
        '"><h2>' +
        html(p.title) +
        '</h2><div class="path">' +
        html(p.page) +
        '</div>' +
        p.items.map((r) => card(r, tokens)).join('') +
        '<a href="#top">回目录 ↑</a></section>',
    )
    .join('')
  return (
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>' +
    book.day +
    ' · 讲义笔记</title><style>' +
    css +
    '</style></head><body><main id="top"><div class="eyebrow">YSYX　 /　讲义笔记</div><h1>' +
    book.day +
    '</h1><div class="summary">' +
    book.pages.length +
    ' 篇讲义　·　' +
    book.total +
    ' 条记录</div><div class="counts">' +
    [...book.counts]
      .map(([name, count]) => '<small>' + html(name) + ' ' + count + '</small>')
      .join('') +
    '</div>' +
    (book.missing.length
      ? '<p class="error">附件未能导出　' + book.missing.join('、') + '</p>'
      : '') +
    '<nav>' +
    menu +
    '</nav>' +
    groups +
    '</main></body></html>'
  )
}
export function markdown(book) {
  const out = [
    '# ' + book.day + ' · 讲义笔记',
    book.pages.length + ' 篇讲义 · ' + book.total + ' 条记录',
  ]
  for (const p of book.pages) {
    out.push('## ' + md(p.title), md(p.page))
    for (const r of p.items) {
      out.push(
        '### ' +
          r.num +
          ' · ' +
          r.time +
          ' · ' +
          md(r.label) +
          (r.title ? '　' + md(r.title) : '') +
          (r.status ? '　' + md(r.status) : '') +
          (r.conflict ? '　冲突副本' : ''),
      )
      if (r.quote) out.push('> ' + md(r.quote).replaceAll('\n', '\n> '))
      if (r.error) out.push(md(r.error))
      else if (r.rich) out.push(r.rich(r.images, (row) => html(row.text), r.detect).md)
      else if (r.format === 'code') {
        const fence = '`'.repeat(
          [...r.text.matchAll(/\x60+/g)].reduce((min, x) => Math.max(min, x[0].length + 1), 3),
        )
        out.push(
          fence +
            ({ sv: 'systemverilog', riscv: 'asm', plain: '' }[r.language] ?? r.language) +
            '\n' +
            r.text +
            (r.text.endsWith('\n') ? '' : '\n') +
            fence,
          '[源码文件](' + r.path + ')',
        )
      } else if (r.path) out.push('![' + md(r.title || r.label) + '](' + r.path + ')')
      else out.push(md(r.text).replaceAll('\n', '  \n'))
      out.push(
        '[回原文](<' +
          encodeURI(r.source) +
          '>)' +
          (r.peers.length ? '　关联 ' + r.peers.join('、') : ''),
      )
    }
  }
  return out.join('\n\n') + '\n'
}
