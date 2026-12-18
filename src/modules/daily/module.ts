import { compute } from '../../data/compute.js'
import type { Module } from '../../contracts'
import { typing } from '../../surfaces/dom.js'
import { collect } from './collect.js'
import { archive } from './zip.js'
import { webpage, markdown } from './render.js'
import style from './journal.css'
export default {
  id: 'daily',
  label: '每日导出',
  description: '按本地日期打包各篇讲义的今日笔记、原图、手绘与源码。Alt+Shift+E',
  optional: ['syntax', 'study'],
  activate(c) {
    let running = false
    async function save() {
      if (running) return c.say('正在导出，请稍候')
      if (!c.active() || c.busy()) return c.say('请先完成当前操作')
      running = true
      try {
        if (!(await c.finishEdit())) return
        const date = new Date(),
          syntax = c.use('syntax.tokens')
        const book = await collect(await c.snapshot(), date, {
          journalEntry: c.journalEntry,
          asset: c.asset,
          labelFor: c.labelFor,
          detect: syntax?.detect,
          status: (n) => c.use('badge')?.(n)?.name,
        })
        if (!book.total) return c.say('今天还没有保存过笔记')
        const files = [
          ['index.html', webpage(book, style, syntax?.tokens)],
          ['notes.md', markdown(book)],
          ...book.files,
        ]
        const url = URL.createObjectURL(
          await compute('daily', { files, date }, () => archive(files, date)),
        )
        const link = document.createElement('a')
        link.href = url
        link.download = 'YSYX-' + book.day + '.zip'
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 60000)
        c.say(
          '已生成 ' +
            book.total +
            ' 条笔记' +
            (book.missing.length
              ? '，有 ' + book.missing.length + ' 个附件未能导出'
              : '，解压后打开 index.html'),
        )
      } catch (e) {
        c.say('导出失败 · ' + e.message)
      } finally {
        running = false
      }
    }
    c.command({
      id: 'today',
      label: '导出今天',
      order: 0,
      keywords: '导出 今日 当天 笔记 图片 手绘 代码 学习日报 下载 ZIP Markdown HTML Alt+Shift+E',
      run: save,
    })
    c.scope.on(document, 'keydown', (e) => {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.isComposing ||
        !e.altKey ||
        !e.shiftKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.code !== 'KeyE' ||
        typing(e.target)
      )
        return
      if (typing(c.ui.activeElement) && !c.ui.activeElement.closest('.card,.write-page')) return
      e.preventDefault()
      save()
    })
  },
} satisfies Module
