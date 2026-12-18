import type { Module } from '../../contracts'
import { articleRegions } from './service'
import { insertCommands } from './commands.js'
import { validPaper, summaryOf } from './content.js'
import { defaultWidth, widthFields } from './layout/CardWidth.js'
import styles from './style.css'
export default {
  styles,
  optional: ['writing'],
  id: 'space',
  journal: (n, prefs, descriptor) =>
    n.payload.writing
      ? (descriptor?.('writing')?.journal?.(n, prefs) ??
        (n.payload.text ? { text: n.payload.text } : null))
      : null,
  label: '段间留白',
  description: '在正文插入可命名和折叠的留白，支持文字、图片、代码和手写',
  display: {
    label: '留白',
    order: 6,
    common: ['inputMode', 'expandFocus', 'afterExpand', 'collapseView', 'follow'],
    help: '点击收起栏即可展开。点「保持展开」只固定这一次。新建留白默认保持展开。',
    fieldsFor: widthFields,
    fields: {
      inputMode: {
        label: '新留白',
        initial: 'write',
        choices: { write: '直接写字', canvas: '卡片画布' },
      },
      expandFocus: {
        label: '展开留白时',
        initial: 'end',
        choices: { end: '到末尾续写', read: '留在原处查看' },
      },
      collapseView: {
        label: '收起留白时',
        initial: 'back',
        choices: { back: '回到展开前的位置', heading: '显示留白标题' },
      },
      afterExpand: {
        label: '点回讲义时',
        initial: 'fold',
        choices: { fold: '保存并收起留白', keep: '保持留白展开' },
      },
      defaultWidth,
      follow: {
        label: '长留白快捷栏',
        initial: 'show',
        choices: { show: '自动显示', compact: '精简显示', off: '关闭' },
      },
      search: {
        label: '新建 · 自动找空位',
        initial: 'yes',
        choices: { yes: '开启', no: '关闭，追加到底部' },
      },
      scale: {
        label: '新建 · 自动缩放',
        initial: 'no',
        choices: { no: '关闭', yes: '开启，限制预览大小' },
      },
      packing: {
        label: '新建 · 自动排放',
        initial: 'off',
        choices: { off: '关闭', column: '单列追加', two: '自由双列' },
      },
      arrangement: {
        label: '展开或调高时',
        initial: 'flow',
        choices: { flow: '整体腾位', free: '自由摆放', local: '局部避让' },
      },
      shortcut: {
        label: '底栏留白按钮',
        initial: 'show',
        choices: { show: '显示', hide: '收起到更多' },
      },
    },
  },
  validate: validPaper,
  summary: summaryOf,
  activate(c) {
    const regions = articleRegions(c)
    c.provide('regions', regions.service)
    insertCommands(c, regions)
  },
} satisfies Module
