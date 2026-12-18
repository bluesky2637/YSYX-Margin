import type { Module } from '../../contracts'
import { workspaceManager } from './WorkspaceManager.js'
import { pageSearchPreference } from '../../sites/ysyx/shortcuts.js'
import { modes } from './ViewportAdapter.js'
import styles from './style.css'

export default {
  id: 'workspace',
  label: '左右留白',
  styles,
  description: '调整讲义两侧的笔记区域，支持专注阅读和窄屏平移',
  display: {
    label: '工作区',
    order: 7,
    help: '拖分隔线调整栏宽，双击恢复上一次宽度。窄屏可点左右栏切换，或平移浏览。工作区暂时隐藏讲义目录，切回原始布局即可恢复。',
    fields: {
      mode: { label: '页面布局', initial: 'original', choices: modes },
      slashSearch: {
        label: '讲义 / 搜索',
        initial: 'page',
        choices: { page: '只在阅读时启用', off: '关闭斜杠快捷键' },
      },
      compact: {
        label: '窄屏或竖屏',
        initial: 'auto',
        choices: { auto: '自动切换单侧', pan: '保留双侧并横向平移' },
      },
    },
  },
  activate(c) {
    pageSearchPreference(c)
    c.provide('workspace', workspaceManager(c))
  },
} satisfies Module
