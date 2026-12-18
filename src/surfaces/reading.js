// Card visibility belongs to the reader. Never persist it as a change to a note.
const choices = { marks: '只留下划线', auto: '页边不足时隐藏', show: '始终显示卡片' }
const option = (label) => ({
  label,
  initial: 'inherit',
  choices: { inherit: '跟随默认', ...choices },
})
export const reading = {
  id: 'reading',
  display: {
    label: '阅读布局',
    order: 0,
    common: ['mode', 'vocabulary', 'text', 'code', 'local'],
    help: '只影响独立页边卡片。正文留白和里面的内容照常显示。自动模式在两侧都不足 160 像素时隐藏。独立笔记没有段落虚线，可从「索引」打开或点击匹配的标题。',
    fields: {
      mode: { label: '页边卡片默认', initial: 'marks', choices },
      vocabulary: option('单词卡'),
      text: option('文字与双击笔记'),
      code: option('代码笔记'),
      image: option('独立图片'),
      ink: option('页边手写'),
      local: {
        label: '未匹配笔记的段落标记',
        initial: 'yes',
        choices: { yes: '短下划线', no: '仅从索引打开' },
      },
    },
  },
}
export function marksOnly(prefs, kind, narrow) {
  const mode = prefs[kind] && prefs[kind] !== 'inherit' ? prefs[kind] : prefs.mode
  return mode === 'marks' || (mode === 'auto' && narrow)
}

// A temporary reveal is scoped to this view. It cannot change the stored
// collapsed state and a failed flush must keep the editor on screen.
export function temporaryCards(view, finish, layout) {
  const opened = () => [...view.values()].filter((r) => r.temporary)
  return {
    active: () => opened().length > 0,
    contains: (target) => opened().some((r) => r.box.contains(target)),
    show(r) {
      if (!r.marksOnly) return
      r.temporary = true
      layout.layout()
    },
    async leave(target, current) {
      const closing = opened().filter((r) => !r.box.contains(target) && !r.focused)
      if (!closing.length || !(await finish()) || !current()) return
      for (const r of closing) r.temporary = false
      layout.layout()
    },
  }
}
