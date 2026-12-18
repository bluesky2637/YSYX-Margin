import { el } from '../../surfaces/dom.js'
import type { Module } from '../../contracts'
import { markdownDisplay } from './markdown.js'
import { writingMounts } from './mounts'
import { writingJournal } from './schema.js'
import { mountGuide } from './guide.js'
import guideCss from './guide.css'
import styles from './style.css'
import light from 'highlight.js/styles/github.css'
import dark from 'highlight.js/styles/github-dark.css'

export default {
  id: 'writing',
  label: '连续书写',
  styles: styles + guideCss,
  optional: ['syntax', 'completion'],
  description: '在段间和页边直接写字，插入可缩放的图片与高亮代码块。',
  extraDisplay: { markdown: markdownDisplay },
  display: {
    label: '连续书写',
    order: 8,
    common: ['draftExit', 'doubleAnchor', 'doubleExit', 'expandedExit', 'codeTheme'],
    help: '页边笔记始终自动保存。收起方式从下一次新建或展开起生效，不影响整块正文留白。释义设置也适用于单词卡。',
    fields: {
      draftExit: {
        label: '释义点到外面时',
        initial: 'save',
        choices: {
          save: '自动保存并收起',
          keep: '自动保存，保持展开',
          manual: '保持编辑，手动保存',
        },
      },
      doubleAnchor: {
        label: '双击页边空白处',
        initial: 'page',
        choices: { page: '新建独立笔记', block: '关联附近段落' },
      },
      blankExit: {
        label: '双击后没有输入',
        initial: 'cancel',
        choices: { cancel: '离开时取消空笔记', keep: '保留空笔记' },
      },
      doubleExit: {
        label: '双击新建页边笔记后',
        initial: 'keep',
        choices: { keep: '保持展开', fold: '点外面保存并收起' },
      },
      summaryOpen: {
        label: '展开笔记摘要',
        initial: 'single',
        choices: { single: '单击展开', double: '双击展开' },
      },
      expandedExit: {
        label: '展开已有笔记后',
        initial: 'fold',
        choices: { fold: '点外面保存并收起', keep: '保持展开' },
      },
      codeTheme: {
        label: '代码块背景',
        initial: 'light',
        choices: { light: 'GitHub 浅色', dark: 'GitHub 深色' },
      },
    },
  },
  journal: (n) => writingJournal(n.payload),
  activate(c) {
    c.command({
      id: 'guide',
      label: 'Markdown 语法',
      group: 'more',
      order: 5,
      keywords: '手册 语法 快捷键 标题 表格 粘贴 复制 markdown 帮助',
      run: () => mountGuide(c.panel('Markdown 语法手册')),
    })
    const service = writingMounts(c)
    c.provide('writing', service)
    const colors = el('style', c.ui)
    const theme = () => {
      const night = c.display().codeTheme === 'dark'
      const key = night ? 'dark' : 'light'
      if (colors.dataset.theme === key) return
      colors.dataset.theme = key
      colors.textContent = '@scope (.write-code) {' + (night ? dark : light) + '}'
      c.ui.host.classList.toggle('writing-dark', night)
    }
    theme()
    c.refresh(theme)
    c.scope.add(() => {
      colors.remove()
      c.ui.host.classList.remove('writing-dark')
    })
    c.input(
      'double',
      (_, point) => {
        if (!point.region) return false
        c.use('regions')
          ?.write(point.region, true)
          .catch((err) => c.say(err.message))
        return true
      },
      100,
    )
  },
} satisfies Module
