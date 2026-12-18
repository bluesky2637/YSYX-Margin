import { btn, el } from '../../surfaces/dom.js'

// The in-product help and the offline reference are built from the same entries.
export const sections = [
  [
    '段落与标题',
    [
      [
        '一级到六级标题',
        '输入',
        '只在行首输入 1～6 个 #，再按空格。标题写完按回车继续正文。',
        '# 文件操作\n## 文件路径\n### 读取文件\n#### read_line()\n##### 参数\n###### 返回值',
        'Ctrl + Alt + 1～6 设置级别，Ctrl + Alt + 0 回到正文。Ctrl + 数字可能被浏览器用于换标签或缩放。',
      ],
      [
        '下划线式标题',
        '粘贴',
        '文字下一行写等号或短横线，分别表示一级和二级标题。',
        '内存访问\n========\n\n读与写\n------',
      ],
      [
        '段落与空行',
        '输入',
        '编辑器按 Enter 新建段落。Markdown 源文用一个空行分段，普通单换行通常是软换行。',
        '先看访问地址。\n\n再看访问长度。',
      ],
      [
        '段内换行',
        '按键',
        '按 Shift + Enter 保留在同一段。Markdown 源文可在行尾加两个空格，或用一个反斜杠再换行。',
        '先看地址\\\n再看长度',
      ],
      [
        '分隔线',
        '输入',
        '空段落中输入连续三个短横线。Markdown 源文也可以用三个星号或三个下划线。上一行有文字时，先空一行，避免变成标题。',
        '---',
      ],
      [
        '转义与字符实体',
        '参考',
        '反斜杠可让标点按原样显示。Markdown 也能用实体表示特殊字符。需要保留源文时用纯文本粘贴。',
        '\\*原样显示星号\\*  \\# 标题符号\n&lt;addr&gt;  A &amp; B',
      ],
    ],
  ],
  [
    '文字格式',
    [
      [
        '加粗',
        '输入',
        '两侧各放两个星号或下划线。先输入标记再写内容，标记内侧不留空格。',
        '**访存条件** 或 __输出条件__',
        'Ctrl + B',
      ],
      [
        '斜体',
        '输入',
        '两侧各放一个星号或下划线。变量名里的下划线一般是普通字符。',
        '*仅在调试时开启* 或 _可选_',
        'Ctrl + I',
      ],
      [
        '粗斜体与嵌套',
        '粘贴',
        '三个星号可组合粗体与斜体。嵌套时按对应顺序闭合。',
        '***关键条件***\n\n**先看地址，再看 *长度*。**',
      ],
      ['删除线', '输入', 'GitHub 风格。两侧各放两个波浪号。', '~~每次都输出~~', 'Ctrl + Shift + S'],
      [
        '高亮',
        '输入',
        '插件扩展。两侧各放两个等号，其他 Markdown 阅读器的支持情况不同。',
        '==只记录目标地址==',
        'Ctrl + Shift + H',
      ],
      [
        '下划线',
        '按键',
        '选中文字按 Ctrl + U。CommonMark 没有专用的下划线标记，双下划线用于加粗。',
        '',
        'Ctrl + U',
      ],
      ['清除格式', '按键', '清除选区的文字样式，块级内容恢复成普通段落。', '', 'Ctrl + 反斜杠'],
      [
        '行内代码',
        '输入',
        '一对反引号包住函数名。中间的星号和下划线按原文显示。',
        '\x60read_line(buf, len)\x60',
        'Ctrl + E 或 Ctrl + Shift + 反引号',
      ],
      [
        '行内代码含反引号',
        '参考',
        '外层用更多反引号，必要时在两端各留一个空格。',
        '\x60\x60 a \x60 b \x60\x60',
      ],
    ],
  ],
  [
    '列表与引用',
    [
      [
        '无序列表',
        '输入',
        '行首输入短横线、星号或加号再按空格。回车自动续项，空项再回车退出。',
        '- 读地址\n- 读长度\n- 读返回值',
        'Ctrl + Shift + 8 或 Ctrl + Shift + ]',
      ],
      [
        '有序列表',
        '输入',
        '行首输入数字、英文句点和空格。Markdown 源文也允许 1) 这种写法。',
        '1. 计算地址\n2. 判断地址范围\n3. 读取数据',
        'Ctrl + Shift + 7 或 Ctrl + Shift + [',
      ],
      [
        '嵌套列表',
        '输入',
        '编辑时用 Tab 缩进，Shift + Tab 退回上级。源码中的子项对齐上级文字起点。',
        '1. 进入 read_line()\n   - 读取第一行\n   - 读取下一行\n2. 查看结果',
      ],
      [
        '待办清单',
        '输入',
        '直接打字时在新行输入 [ ] 或 [x] 再按空格。整段粘贴可用下面的 GitHub 写法。勾选状态会保存。',
        '- [x] 查找 read_line()\n- [ ] 对照 write_line()',
        'Ctrl + Shift + 9',
      ],
      [
        '引用与多级引用',
        '输入',
        '行首输入 > 和空格。多个 > 表示多层引用，引用中可以包含列表。',
        '> 什么时候写入文件？\n>\n> > 先核对文件名和保存位置。',
        'Ctrl + Shift + Q',
      ],
      [
        '列表中的代码',
        '粘贴',
        '围栏和代码缩进到列表正文的起始列。遇到复杂嵌套，用空行分隔。',
        '1. 先读取数据\n\n   \x60\x60\x60c\n   int data = read_byte(file);\n   \x60\x60\x60\n\n2. 记录结果',
      ],
    ],
  ],
  [
    '代码与快捷输入',
    [
      [
        '标准代码围栏',
        '输入',
        '在新段落输入三个反引号和语言名，再按回车进入代码块。结尾另起一行输入三个反引号再按回车。也支持波浪号围栏。',
        '\x60\x60\x60c\nif (save_title) {\n  printf("read %d bytes\\n", len);\n}\n\x60\x60\x60',
        'Ctrl + Shift + K 切换代码块，Ctrl + Enter 回到正文。',
      ],
      [
        '中文输入法的代码围栏',
        '输入',
        '插件额外支持三个或四个间隔号、全角反引号。英文三个句点 ... 不会触发。',
        '···c\nint data = read_byte(file);\n···',
        '输入 ··· 后按空格或回车可自动识别语言。',
      ],
      [
        '同一行写完代码',
        '输入',
        '在新段落输入一对间隔号围栏，末尾按回车。',
        '···c int len = 4; ····',
      ],
      [
        '语言与补全',
        '按键',
        '支持自动、C、C++、Verilog、SystemVerilog、RISC-V、Makefile、Bash、Python 和纯文本。可在代码块上方切换。',
        'c   cpp   verilog   sv   riscv   makefile   bash   python   text',
        '↑ ↓ 选择补全，Tab 接受，Esc 关闭，无提示时 Tab 缩进。',
      ],
      [
        '代码里再写围栏',
        '粘贴',
        '外层使用比内部更长的连续反引号，或将外层换成波浪号。',
        '\x60\x60\x60\x60text\n\x60\x60\x60c\nint a = 1;\n\x60\x60\x60\n\x60\x60\x60\x60',
      ],
      [
        '缩进代码块',
        '参考',
        '标准源文可以用四个空格缩进，前面空一行。插件里建议优先用代码围栏指定语言。',
        '前文\n\n    int len = 4;\n    return len;',
      ],
    ],
  ],
  [
    '表格与复制',
    [
      [
        '三列对照表',
        '粘贴',
        '复制整张表，包含表头和第二行分隔符。在普通正文中粘贴。也能从网页直接选择渲染好的表格复制。',
        '| 功能 | 屏幕输出 | 文件输出 |\n| --- | --- | --- |\n| 功能开关 | CONFIG_SCREEN | CONFIG_FILE |\n| 输出条件 | show_title | save_title |\n| 过滤依据 | 例如屏幕宽度 | 例如剩余空间 |\n| 输出函数 | show_line() | save_line() |',
      ],
      [
        '列对齐和竖线',
        '粘贴',
        '分隔符左边放冒号表示左对齐，两边放表示居中，右边放表示右对齐。正文单元格里的竖线需要转义。',
        '| 左 | 中 | 右 |\n| :--- | :---: | ---: |\n| A \\| B | **读** | 4 |',
      ],
      [
        '编辑表格',
        '按键',
        '选择工具栏「表格」插入 3 × 3 表格。点进单元格后，同一菜单可增删行列、切换表头或合并与拆分。标准 Markdown 表格不能表示合并单元格。',
        '',
        'Tab 下一格，Shift + Tab 上一格，Ctrl + Z 撤销。',
      ],
      [
        '保留复制格式',
        '按键',
        '选中网页上的表格、标题、列表、代码一起复制，粘到正文。只有纯文本时，规则的制表符分列也能识别。只剩空格时无法可靠找回原来的列。',
        '',
        'Ctrl + C 复制，Ctrl + V 粘贴，Ctrl + Shift + V 只贴文字。',
      ],
      [
        '制表符分列',
        '粘贴',
        '至少两行两列，各行列数相等且首列非空。复制这个例子即可试用。',
        '访问类型\t地址\t长度\n读\t0x80000000\t4\n写\t0x80000004\t2',
      ],
    ],
  ],
  [
    '链接与图片',
    [
      [
        '行内链接',
        '粘贴',
        '括号内写完整网址。链接标题可用双引号包围。插件保留 HTTP、HTTPS 与 mailto 链接。',
        '[YSYX 讲义](https://ysyx.oscc.cc/docs/2407/d/5.html "设备与输入输出")',
      ],
      [
        '引用式链接',
        '粘贴',
        '引用标识与目标定义配合使用。完整式、折叠式、简写式可以共用目标，复制时一起选中定义。',
        '[查原文][讲义]、[讲义][]、[讲义]\n\n[讲义]: https://ysyx.oscc.cc/docs/2407/d/5.html',
      ],
      [
        '自动链接',
        '参考',
        'CommonMark 可用尖括号标明网址或邮箱。GitHub 还会识别一些裸网址。插件里需要可点击的链接时，建议用行内链接格式。',
        '<https://ysyx.oscc.cc/>\n<reader@example.org>',
      ],
      [
        '图片和图片链接',
        '参考',
        '源文在链接前加叹号，可以用引用式写法。插件不自动下载外部图片。请粘贴截图、拖入本地文件或点「图片」。',
        '![访存流程](images/lw.png)\n[![访存流程](images/lw.png)](https://ysyx.oscc.cc/)',
      ],
      [
        '图旁写字',
        '按键',
        '图片缩到 25% 或 50% 后可以在旁边写。下拉框可选择图左、图右或独占一行。窄屏会自动上下排列。',
        '',
        'Alt + Enter 移到图下，代码块内先按 Ctrl + Enter。',
      ],
    ],
  ],
  [
    '扩展语法与边界',
    [
      [
        '脚注',
        '参考',
        '部分平台用脚注关联补充说明。插件不会生成可跳转的脚注。',
        '读入一个字。[^word]\n\n[^word]: 在这个例子中是 4 个字节。',
      ],
      [
        '数学公式',
        '参考',
        '支持数学排版的工具可渲染行内公式和独立公式。当前插件保留公式文本。',
        '$a = b + c$\n\n$$\nA = R[rs1] + imm\n$$',
      ],
      [
        'Mermaid 流程图',
        '参考',
        '支持 Mermaid 的阅读器可把代码围栏渲染成图。插件按代码保留，想直接看图可贴截图。',
        '\x60\x60\x60mermaid\nflowchart LR\n  main --> read_file --> parse_text --> show_page\n\x60\x60\x60',
      ],
      [
        '提示块',
        '参考',
        'GitHub 提示块包括 NOTE、TIP、IMPORTANT、WARNING、CAUTION。插件按普通引用显示。',
        '> [!TIP]\n> 先缩小要看的地址范围。',
      ],
      [
        '原生 HTML 与折叠',
        '参考',
        '支持原生 HTML 的阅读器可用 details 折叠。插件不执行粘贴的 HTML 源码，折叠请用留白栏。',
        '<details>\n<summary>查看调用链</summary>\n\nmain → read_file → parse_text\n\n</details>',
      ],
      [
        '上下标和定义列表',
        '参考',
        '不同工具支持不同。插件没有专用的上标、下标或定义列表节点。',
        'x^2^   H~2~O\n\n文件输出\n: 把文本存入文件',
      ],
      [
        '目录与文档元数据',
        '参考',
        '部分编辑器可读 YAML 元数据或生成目录。这些写法不属于通用 Markdown 核心，插件不会自动生成目录。',
        '---\ntitle: 访存笔记\n---\n\n[TOC]',
      ],
    ],
  ],
  [
    '编辑与保存',
    [
      [
        '撤销和恢复',
        '按键',
        '若某个标记被自动转换，可先尝试撤销。仅想粘贴原始符号时，使用纯文本粘贴。',
        '',
        'Ctrl + Z 撤销，Ctrl + Shift + Z 重做。',
      ],
      [
        '调整输入习惯',
        '按键',
        '更多 → 显示设置 → Markdown 快捷键。可分别设置标题、格式、自动排版、围栏和 Markdown 粘贴。关闭 Markdown 转换时，网页富文本仍可保留。',
        '',
        '浏览器可能先处理部分快捷键。Mac 通常将 Ctrl 换成 ⌘。',
      ],
      [
        '留白的临时展开',
        '按键',
        '点击收起栏中间、标题或「展开」。点回讲义先保存再收起。可以点「保持展开」，或在显示设置的「留白」里切换默认行为。',
        '',
        '点击铅笔改标题。新建的留白默认保持展开。',
      ],
      [
        '导出与备份',
        '按键',
        '日记导出包含 HTML、Markdown 和本地图片。要保留图文并排或合并单元格，优先看 HTML。要完整恢复编辑状态，请用「模块与备份」里的 JSON 备份。',
        '',
        'Alt + Shift + E 导出当天笔记。',
      ],
    ],
  ],
]

export function mountGuide(parent) {
  const root = el('div', parent, 'md-book')
  const bar = el('div', root, 'md-find')
  const line = el('div', bar, 'md-find-row')
  const input = el('input', line)
  input.type = 'search'
  input.placeholder = '搜索语法或按键，如 表格、引用、Ctrl'
  input.setAttribute('aria-label', '搜索 Markdown 语法')
  const filter = el('select', line)
  filter.setAttribute('aria-label', '语法分类')
  for (const title of ['全部分类', ...sections.map((s) => s[0])]) el('option', filter, '', title)
  const result = el('div', bar, 'md-count')
  el(
    'p',
    root,
    'md-intro',
    '「输入」在新段落中打字。「粘贴」复制完整示例到正文。「按键」使用快捷键或工具栏。「参考」是其他阅读器可用的写法，插件不保证渲染。',
  )
  const list = el('div', root, 'md-sections')
  const groups = sections.map(([title, entries], i) => {
    const group = el('section', list)
    const h = el('h2', group)
    el('span', h, '', String(i + 1).padStart(2, '0'))
    el('b', h, '', title)
    const cards = entries.map(([name, kind, detail, source, hint]) => {
      const box = el('article', group)
      const top = el('div', box, 'md-book-top')
      el('h3', top, '', name)
      const tag = el('span', top, 'md-mode', kind)
      tag.dataset.kind = kind
      el('p', box, '', detail)
      if (source) {
        const code = el('pre', box, '', source)
        const copy = btn(
          top,
          '复制示例',
          async () => {
            try {
              await navigator.clipboard.writeText(source)
              copy.textContent = '已复制'
            } catch {
              const r = document.createRange()
              r.selectNodeContents(code)
              const selection = window.getSelection()
              selection.removeAllRanges()
              selection.addRange(r)
              copy.textContent = '请按 Ctrl+C'
            }
            setTimeout(() => (copy.textContent = '复制示例'), 1600)
          },
          '复制 ' + name + ' 的示例',
          'md-copy',
        )
      }
      if (hint) el('div', box, 'md-key', hint)
      return { box, text: [title, name, kind, detail, source, hint].join(' ').toLowerCase() }
    })
    return { group, cards }
  })
  function update() {
    const query = input.value.toLowerCase().trim().split(/\s+/)
    let count = 0
    groups.forEach(({ group, cards }, i) => {
      let shown = 0
      for (const { box, text } of cards) {
        box.hidden =
          !!(filter.selectedIndex && filter.selectedIndex !== i + 1) ||
          !query.every((part) => text.includes(part))
        if (!box.hidden) shown++
      }
      group.hidden = !shown
      count += shown
    })
    result.textContent = count
      ? '共 ' + count + ' 条 · 适用于 YSYX Margin 7.3.0'
      : '没有找到匹配项，换个关键词或选择全部分类。'
  }
  input.oninput = filter.onchange = () => {
    update()
    const panel = root.closest('.panel')
    if (root.closest('.md-more-help')) root.scrollTop = 0
    else if (panel) panel.scrollTop = 0
    else window.scrollTo(0, 0)
  }
  update()
  const foot = el('div', root, 'md-refs')
  el('span', foot, '', '核对规范')
  for (const [title, url] of [
    ['CommonMark 0.31.2', 'https://spec.commonmark.org/0.31.2/'],
    ['GitHub Flavored Markdown', 'https://github.github.com/gfm/'],
  ]) {
    const a = el('a', foot, '', title)
    a.href = url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
  }
}
