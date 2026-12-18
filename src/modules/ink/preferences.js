import { markFields, colorField, previewMark } from '../../data/mark-style.js'
import { el } from '../../surfaces/dom.js'
export const strokeSizes = { 1: '1 px', 2: '2 px', 3: '3 px', 5: '5 px', 8: '8 px', 12: '12 px' }
export const penPatterns = { solid: '实线', dashed: '虚线', dotted: '点线' }
export const inkDisplay = {
  label: '手绘',
  order: 5,
  common: ['pen', 'size', 'dash', 'hue', 'pattern', 'weight', 'line'],
  help: '画笔默认值只影响新笔迹。选文标记用于提示这段文字有附图，点它可收起或展开画面。',
  fields: {
    pen: colorField('画笔颜色', '#126f69'),
    size: { label: '画笔粗细', initial: '3', choices: strokeSizes },
    dash: { label: '笔迹线型', initial: 'solid', choices: penPatterns },
    ...markFields('#9854c1', 'dashed', 'strong', '附图标记'),
    fold: { label: '选文手绘完成后', initial: 'yes', choices: { yes: '自动收起', no: '保持展开' } },
  },
  preview(root, prefs) {
    previewMark(root, prefs, '这段文字有手绘附图')
    const pen = el('div', root)
    pen.style.cssText =
      'margin:12px 0 6px;width:62%;border-top:' + prefs.size + 'px ' + prefs.dash + ' ' + prefs.pen
  },
}
