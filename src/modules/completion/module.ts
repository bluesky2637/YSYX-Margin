import type { Module } from '../../contracts'
import styles from './style.css'
import { completions } from './extension.js'

export default {
  styles,
  id: 'completion',
  label: '代码补全',
  description: '在输入位置下方显示候选词。方向键选择，Tab 接受，Esc 关闭。',
  activate(c) {
    c.provide('editor.completion', completions)
  },
} satisfies Module
