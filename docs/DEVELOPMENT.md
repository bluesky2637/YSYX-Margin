# 开发记录与测试入口

以下路径和命令均以仓库根目录为准。早期版本说明仅供维护时查阅。

## 7.4.1 代码块光标

留白、独立笔记和释义共用代码块定位逻辑。修正空行被定位到下一行的问题，点击行号可移到该行开头。原有文字位置和选区操作由 ProseMirror 处理。定位仅在指针操作时查询，不改变正文或保存格式。

浏览器回归用例 CURSOR741 检查实际选区、空行输入、拖选、横向滚动、中文输入和保存。

## 7.4.0 性能与资源管理

扩展的 MV3 Service Worker 按需构建笔记全文索引。每次只更新发生变化的记录，返回匹配编号。保留中文子串、标识符和原有筛选。目录便携包使用独立的 archive.js 线程读取、校验及压缩。每日 ZIP 与 JSON 编解码使用随包构建的独立 Worker，网页限制创建 Worker 时退回兼容模式。讲义渲染、富文本交互与原生 DOM 操作仍在主线程。

讲义文本与术语匹配按段缓存。文章结构变化时重新定位，编辑器使用 IntersectionObserver 提前加载，离开视口后有 420 毫秒缓冲。输入中、待保存和未提交的编辑保留。休眠后再次打开会重建 Tiptap，局部撤销栈不跨重建保留。数据库历史仍可用。

tests/performance.py 在本地 D5 快照和模拟扩展消息环境运行 Chromium DevTools Performance 录制。设置 CHROMIUM_SHELL、D5_HTML、D5_CSS 和可选的 TRACE（.json.gz 路径），执行 python3 tests/performance.py。可用 EXT 指向其他构建进行对照。指标包含主动回收垃圾后的页面 JS 堆、活跃编辑器、长任务和中文输入往返耗时。

## 7.3.2 输入响应

输入期间让编辑器处理组词，减少全页布局计算和工具栏更新。长文档与拼音组词时沿用已有着色，停顿后补全代码高亮。手动校验目录和设置页状态查询独立排队，慢磁盘不占用日常笔记写入队列。首次绑定、更换目录、断开与记录变更仍按顺序执行。

## 7.3.1 首次设置与只读模式

后台在首次安装或版本更新时检查目录状态。目录缺失或不可用时打开设置页。src/app/directory-gate.js 在首次校验成功后才启动讲义编辑模块。后台在创建、变更和 JSON 导入前检查授权、校验和备份错误。目录恢复和原记录的只读查看、导出始终可用。已打开的讲义通过存储事件切换状态，断开后保留编辑器实例，恢复后尝试提交未保存的正文。

tests/vault.py 加入首次设置、窄屏收起、旧记录查看与导出、校验失败、断开后重连及升级不重复提醒等场景。测试使用模拟的扩展事件与选目录操作。

## 7.3.0 数据持久化

选择专用目录并授权的步骤见《使用说明.txt》。安装时覆盖原扩展目录，保留原扩展 ID。alarms 权限用来唤醒后台重试未完成的目录写入。

- 编辑器调用 Store。src/background/worker.js 负责消息来源校验和按序处理写入。src/vault/database.js 用 Dexie 管理扩展来源的 IndexedDB。每次事务同时更新正文、附件、历史、待备份编号和待发布通知。首次启动复制 7.x 本地数据，保留原键。后续 chrome.storage.local 只继续发布笔记镜像供页面监听，偏好也保存在这里。附件和历史由后台按需读取。不要降级后继续编辑。
- src/vault/service.js 管理绑定、增量队列、计时器及失败重试。定时器约 1.8 秒启动一次待写批次，后台重启和每分钟的闹钟均可重新检查。完成时只清理令牌未变化的任务。目录管理消息只接受来自 storage.html 的请求。句柄经 IndexedDB 传递，路径不会从讲义页传入。
- src/vault/format.js 用两个 JSON 文件交替保存一条笔记和对应历史。资源按 SHA-256 命名。先写入并核对变更，再提交带校验和的 index.json。Markdown 和 README 是可重建的阅读副本，异常中断时可能暂时领先于正式索引。恢复以索引、记录和原始资源为准，校验完才写入数据库。校验和用于发现损坏，不证明备份的来源可信。
- options.js 用 File System Access API 连接目录，用 fflate 打包 ZIP。目录、ZIP 都是单向快照，支持跨设备手动迁移。多个设备不可同时写同一目录。再次连接时同一编号出现不同内容将停止导入。保留完整目录及独立 ZIP 副本。历史比较使用 jsdiff，界面按需计算标题和正文差异，单独提示附件变化。
- tests/vault.py 在 Chromium 中运行打包后的工作线程和设置页，使用真实 IndexedDB 与浏览器私有文件系统。模拟扩展通信、目录选择与故障。构建后设置 CHROMIUM_SHELL 并执行 python3 tests/vault.py，覆盖迁移、增量、授权恢复、写入中断、清库恢复、损坏文件、跨来源 ZIP 恢复和冲突保护。真实操作系统的目录授权和卸载流程需要在桌面浏览器验收。

## 7.2.11 连续操作与保存

- 留白和独立笔记共用标题保存逻辑。留白标题可点外面保存，按 Esc 撤销本次命名。代码块支持键盘或文本扩展工具一次输入多行。Ctrl+S 或 ⌘S 在正文编辑器内立即写入。
- 面板切换等待保存结果。索引支持回车打开首个可查看结果，忽略输入法选词和按键重复。删除后可原地撤销。索引打开正文留白时优先阅读，直接点留白仍遵循展开偏好。
- 进入另一面板从顶部开始，开关模块保持原位置。备份、导入和回收站移到模块列表上方。窄屏面板为通知预留空间。
- 两个标签页同时编辑产生副本后，先写完本轮输入，再让原编辑区显示原稿。若用户仍在输入，光标跟到副本。继续用第 7 版数据格式。

### 浏览器回归

构建后需要 Python 3、Playwright 和 Chromium。设置 CHROMIUM_SHELL 为可用的 Chromium 可执行文件路径。运行下面第一条命令检查全部日常场景，第二条命令只检查连续使用、双标签页和窄屏。

    python3 tests/regression.py --jobs 2
    python3 tests/regression.py JOURNEY731 TABS731 EDGES731 EDGES731+TOUCH52

设置 D5_HTML 和 D5_CSS 为讲义本地副本的两个路径可附加封闭 Shadow DOM 的 D5 场景。每个场景用单独的临时浏览器目录。用真实编辑器、工作线程代码及下载文件检查结果。扩展接口和外站查词使用模拟环境，不能证明在个人配置中成功加载扩展或外部服务可用。原生扩展环境的单独入口为 tests/native.py。

- tests/journey.py 覆盖划词写释义、延迟保存后切到索引、留白写代码、标题保存、刷新、跨章跳转、删除与撤销、日报、空库恢复、重复导入和错误备份。
- 同一文件还检查两个标签页同时编辑及后续输入、窄屏面板可见范围、关闭按钮命中和横屏检索。tests/dock.py 直接检查控件坐标和鼠标命中，防止自动滚动掩盖遮挡。
- RACE729 在存储写入失败时检查保留草稿、离开提醒以及重试后的收起和阅读位置。WS55 检查双侧留白、多行输入、宽度和布局恢复。

## 7.2.10 留白末尾与工具栏避让

- src/surfaces/clearance.js 处理固定工具栏的原始占位、续写滚动距离和按钮避让。src/surfaces/dock.js 收集可见操作区，供顶部和底部两处工具栏共用。下方工具栏临时移位不会改变编辑器使用的测量基准。空间不足时复用「更多」入口。
- 展开或输入时优先保持光标可见，接近末尾时同时容纳保存状态和收起按钮。手动滚动只调整工具栏位置。沿用 7.2.9 的显示选项和存储键。
- 设置 CHROMIUM_SHELL 后运行 DOCK730=1 python3 tests/browser.py，同时设置 TOUCH52=1 可验证触屏布局。它将控件放到原先冲突的位置，检查中心命中，使用鼠标坐标点击，覆盖窄屏、横屏、代码、图片、文末和反复展开。REAL727=1 python3 tests/isolated.py 在封闭 Shadow DOM 中测试，D5_HTML 和 D5_CSS 可指向讲义与样式副本。扩展存储和消息接口由测试模拟。

## 7.2.9 留白续写与常用设置

- 重新打开正文留白时默认将光标移到正文末尾。点回讲义先保存，收起后恢复展开前的阅读位置。可在「更多 → 显示设置 → 常用」分别调整展开、点击外部和收起行为。新建留白、纯画布、刷新页面和索引跳转沿用原交互。
- src/modules/space/return.js 管理单次打开与关闭，frame.js 用讲义占位元素测量阅读位置，writing/controller.js 用 ProseMirror 设置末尾选区。位置只在本次展开期间存于内存。重试保留本次位置，新的鼠标或键盘操作会取消延迟的自动滚动。
- src/app/settings-sections.js 用原模块和字段生成常用入口。模块在 display.common 中列出直接显示的选项，其余选项放在「高级设置」。未声明时全部显示。各处共用同一存储键，旧样式和笔记无需迁移。
- 设置 CHROMIUM_SHELL 后，分别运行 NAV729=1、RACE729=1、PREF729=1、SPACE727=1、STYLES46=1 对应的 python3 tests/browser.py。REAL727=1 python3 tests/isolated.py 验证封闭 Shadow DOM 中的复制、续写和返回。可用 D5_HTML 与 D5_CSS 指定本地讲义副本。这些测试模拟扩展 API。原生扩展加载测试见 tests/native.py。

## 7.2.8 独立笔记与浮窗删除

双击讲义页边默认新建独立笔记。点「标题」命名后，其他章节出现相同文字时可回看。未命名的笔记可通过「索引 → 独立笔记」检索。选中文字后点「＋文字」仍会关联选区。「更多 → 显示设置 → 连续书写 → 双击页边空白处」可切回按段落定位。

- 独立笔记的 anchor.type 为 page，不保存原文、邻段或文本哈希。layout.dy 以讲义容器顶部为基准。窄屏显示卡片时临时选择占位位置，不把它写进笔记。同一位置的独立笔记同时显示时自动错开。
- src/modules/recall/local.js 跳过独立笔记的段落标记。terms.js 只用手动填写的标题匹配。「只按划线原文」模式下不匹配独立笔记。原有段落笔记不自动改动，可从单条笔记设置取消段落定位。
- 浮窗和回看管理页共用 src/modules/recall/actions.js，删除前检查编辑状态、记录类型和版本。移入回收站的操作支持撤销。同名笔记、手动关联的其他记录互不影响。
- 7.x 原有记录继续可读。含 page 定位的新备份需要 7.2.8 或更新版本。设置 CHROMIUM_SHELL 后分别运行 PAGE728=1 python3 tests/browser.py 和 DELETE728=1 python3 tests/browser.py 检查新交互。READ725=1 python3 tests/isolated.py 检查封闭 Shadow DOM 中的默认行为。

## 7.2.7 复制排版、语法手册与留白收起

- 编辑器与页边新建笔记共用 src/modules/writing/clipboard.js。富文本通过 ProseMirror 的 schema 解析，表格使用官方 @tiptap/extension-table 3.35.2 的 TableKit，链接使用 StarterKit 中的 Link。兼容 HTML、Markdown 表格和规则的制表符文本。单元格可继续编辑。纯文本、代码块和本地图片各自保留独立入口。
- src/modules/writing/guide.js 是插件手册和离线版的共用内容。运行 node tools/guide.mjs 生成独立 HTML 手册。说明参考 [CommonMark](https://spec.commonmark.org/0.31.2/) 和 [GFM](https://github.github.com/gfm/)。原生 HTML、公式、Mermaid、脚注等参考条目不承诺渲染。
- src/modules/space/return.js 只跟踪手动再次展开的留白。点击讲义或其他笔记时先完成写入，失败或在等待期间重新进入编辑器都会取消收起。滚动、内部卡片、浮动栏和设置不触发。新建留白保留原行为。
- 设置 CHROMIUM_SHELL 后分别带 HTML727=1、MD727=1、CARD727=1、SPACE727=1、GUIDE727=1 运行 python3 tests/browser.py。REAL727=1 python3 tests/isolated.py 用原始构建和封闭 Shadow DOM 测浏览器剪贴板及留白。存储和消息接口由测试桩提供。

## 7.2.6 图文并排和 Markdown

- 图片沿用 Tiptap Image、FileHandler 和 @use-gesture/vanilla。image-layout.js 管理图文方向、正文换行位置和光标，image-view.js 管理图片操作。小图可左右浮动，窄屏临时上下排列。Alt + Enter 从图旁跳到图下。老图片没有 side 字段时保留原排版。
- 连续书写使用 Tiptap 3.35.2 StarterKit、Highlight、extension-list 的 TaskList / TaskItem，以及 @tiptap/markdown 内置的 Marked。markdown.js 在官方规则执行时读取开关，用同一套命令支持键盘和工具栏。输入、粘贴和快捷键可分别开关。未修改上游包。
- 「更多 → 显示设置 → Markdown 快捷键」属于连续书写模块。选项存到 margin7:display:markdown:*。总开关只临时覆盖生效值。Ctrl + 1～6 和 Ctrl + 0 需要浏览器将按键交给页面。建议优先使用 Ctrl + Alt + 数字。
- 编辑区、只读预览、HTML 日记支持图文并排。标准 Markdown 保留图片路径、正文、标题和任务状态。7.2.6 支持读取旧 7.x 笔记。含任务列表的数据请在 7.2.6 或更高版本使用。新文档结构仍通过后台独立校验。
- 设置 CHROMIUM_SHELL 后分别带 FLOW726=1、MD726=1、PREF726=1、TASK726=1 运行 python3 tests/browser.py。WRITING6=1 python3 tests/isolated.py 另测封闭 Shadow DOM 下的标题快捷键、中文围栏和收起保存。均用模拟扩展 API。tests/native.py 需要支持加载解压扩展的完整 Chromium。

## 7.2.5 阅读布局与浮窗

「更多 → 显示设置 → 阅读布局」默认只保留原文标记。五种独立卡片可以分别跟随默认、只留下划线、页边不足时隐藏或始终显示。两侧都不足 160 像素时自动隐藏。手动插入的留白和留白内的内容照常排版。「跨页回看 → 记释义面板」默认跟随选词，也能固定到底部。编辑窗和回看窗可分别拖角调大小，双击斜纹重置。

- src/surfaces/reading.js 处理显示规则和临时打开状态。layout.js 在计算卡片堆叠、连线和占位前排除隐藏项。cards.js 延迟初始化隐藏卡片，首次打开时创建编辑器或读取附件。离开时等待保存，失败则保持可见。
- src/modules/recall/local.js 为没有匹配词且已绑定段落的本页笔记提供短虚线，每个段落合并一处。使用 CSS Custom Highlight，不在讲义插入文字节点。这些入口不加入跨页匹配表。关闭回看或所在段落没有合适的文字时，从「索引」打开。
- src/modules/recall/window.js 使用 Floating UI 定位窗口，跟随选区、避开边界，处理停靠和缩放。窗口宽高独立写入 chrome.storage.local 的 margin7:window:definition 和 margin7:window:preview，不修改笔记。临时缩小视口不覆盖用户尺寸。
- 设置 CHROMIUM_SHELL 后分别运行 READ725=1 python3 tests/browser.py、POP725=1 python3 tests/browser.py、READ725=1 python3 tests/isolated.py。测试使用 Playwright 和模拟扩展接口，后者使用独立执行环境和封闭 Shadow DOM。依赖可见卡片的旧测试会主动选择「始终显示卡片」。

## 双击空白、标题和跨页回看

双击页边新建的文字笔记默认先显示在当前标签页。没有输入就点回讲义、按 Esc 或收起，编辑区随即消失。只写标题、只插入图片、加入代码块都算有内容。已保存的笔记不参与空白清理。「显示设置 → 连续书写 → 双击后没有输入」可切回保留空笔记。

双击页边或选中讲义后点「＋文字」，在笔记顶栏点「标题」命名。按回车、点保存或点回讲义即可保存标题。在「显示设置 → 跨页回看 → 文字笔记匹配方式」选择标题优先、只按标题、只按划线原文或两者都匹配。标题优先时，无标题才用原来的划线内容。只有手动填写的笔记标题会成为标题关键词。匹配忽略英文字母大小写和连续空格，英文标识符按完整边界匹配。名词释义、词卡沿用原来的匹配方式。讲义以外的临时阅读器不收录文字笔记。

## 保存机制

编辑器使用 Tiptap 和 ProseMirror。正文以 JSON 文档保存，另存纯文本以便查找。图片用单独的附件编号，正文中的位置和附件列表顺序对应。数据保存在本机，未启用云同步。

- src/data/writing-session.js 在停笔约 380 毫秒时提交，失焦和收起也会触发保存。保存前会先等本地图片处理完成，写入中的后续修改会接着提交。未成功写入会保留编辑内容，允许重试。
- src/app/blank-notes.js 仅管理双击页边产生的临时笔记。初次保存成功才会转为正常记录。没有提交的临时编辑区不进入回收站、备份、历史版本或跨页索引。
- src/data/store.js 和 src/background/worker.js 通过扩展后台排队提交给 Dexie。笔记、图片和最近 10 个历史版本分开存放，键前缀分别为 margin7:r:、margin7:a: 和 margin7:h:。历史版本包含布局等修改，不等同于最近 10 次正文编辑。撤销栈在当前页面内合并连续输入，与本地的历史版本分开。
- src/data/model.js 按版本和修改字段合并跨标签页写入。相同字段的正文修改冲突时会保留冲突副本。浏览器本地存储不等于云备份，换设备、清理扩展数据或卸载前请先完成独立目录校验或下载 ZIP。
- src/modules/recall/terms.js 收集标题与划线关键词，使用现有的前缀树查找正文。匹配结果从本地记录重建，无需另存标题索引。

运行 NAMED724=1 python3 tests/browser.py 检查跨页匹配、标题修改、选区与回看偏好。运行 EMPTY724=1 python3 tests/browser.py 检查临时笔记、首次保存和空白清理。

## 释义保存与展开偏好

在「更多 → 显示设置 → 连续书写」中选择点到讲义后如何处理释义。默认自动保存并收起，也可保留展开或手动提交。双击页边新建后的收起方式、摘要展开手势、查看已有笔记后的收起方式均可单独设置。设置沿用本地偏好存储，随浏览器重启保留。

src/surfaces/panels.js 在销毁编辑器或切换面板前等待保存，失败时保留原面板。src/modules/writing/draft.js 负责等待图片、合并重复保存请求、处理保存期间的输入及提示未保存状态。记释义和词卡分别提供自己的提交函数。修改理解更新原记录，新增时只有第一次写入会创建记录，此后用该记录的编号更新。要把修改另存成新理解，请在触发自动保存之前使用「另存为新理解」。

运行 DRAFT723=1 python3 tests/browser.py 检查编辑、自动保存、保存失败重试、延迟写入及单词卡。运行 PREF723=1 python3 tests/browser.py 检查三种释义退出设置、双击创建、摘要展开和刷新后的偏好。测试使用 Playwright 和模拟扩展接口，可用 CHROMIUM_SHELL 指定浏览器。

## 临时展开笔记

选择显示页边卡片时，点折叠摘要或「展开」可以查看、编辑文字和代码笔记。点回讲义、切换到另一条笔记或按 Esc 时，会等正在进行的保存完成，再恢复单行摘要。保存失败时编辑器保持打开。点工具栏的「保持展开」可固定这条笔记，手动收起后下次仍可临时查看。

src/surfaces/card-preview.js 只跟踪当前标签页的临时展开状态。查看不会修改笔记版本、撤销栈或其他标签页。文字和代码模块通过 previewOnExpand 启用该功能。正文留白、手写、图片和词卡保留各自的收起方式。可用 AUTOFOLD722=1 python3 tests/browser.py 检查切换、保存失败、延时保存、补全与固定。

## 代码补全浮窗

输入两个或更多字符后，有候选词时会在当前单词下方显示紧凑列表。上下键选择，Tab 接受，Esc 仅收起列表。无可用空间时自动调整位置。中文输入法组词、移开焦点或关闭编辑器会收起浮窗。

src/modules/completion/extension.js 通过 Tiptap Suggestion 提供匹配范围和选择命令。popup.js 使用浏览器原生 Popover 和 Floating UI 跟踪当前词的位置，菜单位于编辑器内容之外，不占用工具栏高度。代码主题和浮窗配色同步。可在「更多 → 模块与备份」关闭「代码补全」。

## 用键盘切换代码与正文

新段落输入 ···c 后按回车，在代码末尾另起一行输入 ··· 或 ···· 后回车，接着写正文。直接按 Ctrl+Enter 也可以从代码块跳到正文。单行可写成「··· int pc = 16; ····」。草稿内和留白内的键盘行为相同。

src/modules/writing/fences.js 处理起止标记、单行简写及粘贴转换，标准 Markdown 继续由 Tiptap 解析。code.js 通过 Tiptap 快捷键处理退出，ProseMirror 在一次事务中移除结束行、定位下一段。controller.js 保留输入法选词行为。Ctrl+Enter 不删除代码中的任何字符。

## 离线英汉词典

选择英文单词，点「＋单词」按偏好填入并保存。空词卡可以一键补齐，含图文的笔记通过「词典」追加到草稿，在「记释义」里也能预览并追加。默认先查讲义术语、词形原形和计算机义，再采用通用释义。编辑区内导入保留已有内容和附件。词典只向编辑器传入纯文本。

数据来自 [skywind3000/ECDICT](https://github.com/skywind3000/ECDICT)，授权和修改说明位于 src/modules/vocabulary/NOTICE.txt。构建时直接复制生成好的 128 个 gzip 分片，包含 399,485 个可查询单词和词形。未收录多词短语和带数字的标识符。分片只包含用于展示的词条、音标、中文释义和原形，应用不回传查询内容。

- src/modules/vocabulary/dictionary.js 由后台按需读取扩展内资源并解压，最多缓存 4 个分片。action.js 注册只读查询命令。
- meanings.js 处理术语优先级和整行去重。import.js 提供选择和追加界面。跨页回看通过可选能力 dictionary.import 使用同一份逻辑。删除 vocabulary 目录后，构建会同时移除词典文件与后台查词命令。
- src/modules/vocabulary/dictionary/index.json 记录 CSV 的 SHA-256 以及分片摘要。上游数据文件的 Git blob 为 0e527e22e0e0d22f012b0ed251a8dddd5891773b。源码包已含可直接构建的索引，无需另下 CSV。
- 如需更新数据，下载上游的 ecdict.csv，在源码目录执行下面的命令，再按新摘要更新 NOTICE.txt 和词条统计。上游 master 会变化。

    python3 tools/build-ecdict.py /path/to/ecdict.csv
    npm test
    npm run build

## 修改入口

| 功能 | 文件 | 职责 |
| --- | --- | --- |
| 编辑器 | src/modules/writing/controller.js | Tiptap、StarterKit、Placeholder、选区、输入法和粘贴 |
| 共用入口 | src/modules/writing/mounts.ts | 页边与段间挂载、可自动保存的释义草稿和单行输入 |
| 文字与代码笔记 | src/modules/text/module.ts 和 src/modules/code/module.ts | 注册创建入口与初始内容，复用同一份编辑器和文档结构 |
| 术语与单词 | src/modules/recall/composer.js 和 src/modules/vocabulary/module.ts | 记录来源、时间线和提交，回看用 ProseMirror 只读渲染 |
| 字段与序列化 | src/modules/writing/fields.js 和 schema.js | 标题、查词字段、Tiptap Markdown、图文预览和导出 |
| 图片 | src/modules/writing/images.js 和 image-view.js | Tiptap Image、FileHandler、@use-gesture/vanilla。拖动时预览，松开后一次提交 |
| 代码 | src/modules/writing/code.js 和 highlighter.js | CodeBlockLowlight、Highlight.js 语法和 GitHub 主题。RISC-V 使用独立 Prism 语法 |
| 补全 | src/modules/completion | Tiptap Suggestion 管理光标范围和建议状态，本地提供候选词与片段 |
| 布局 | src/modules/space 和 workspace | 讲义占位、折叠、滚动定位、两侧留白。ResizeObserver 跟随内容高度 |
| 数据 | src/data/writing-session.js、writing-assets.js、src/background/worker.js | 合并连续编辑、原图引用和版本。文档、可检索文本和附件顺序一并提交 |
| 手写 | src/modules/ink | perfect-freehand 在抬笔时平滑实线，保留虚线、点线和独立笔迹坐标 |
| 导出 | src/modules/daily | 按日期收集讲义与附件，fflate 生成 ZIP |

正文和页边自动保存，释义和单词默认点外面保存，也支持手动提交。标题及查词框用 Tiptap 的简化配置输出纯文本。搜索、筛选、颜色选择等表单保留浏览器控件。网页定位、手写区域、跨页回看和存储事务由插件处理。

## 验证

安装 Python Playwright 并指定 Chromium 的路径。运行示例采用 Bash 语法。

    export CHROMIUM_SHELL=/path/to/chromium
    POPUP721=1 python3 tests/browser.py
    POPUP721=1 TOUCH52=1 python3 tests/browser.py
    KEYS72=1 python3 tests/browser.py
    DICT71=1 python3 tests/browser.py
    RICH7=1 python3 tests/browser.py
    MIX61=1 TOUCH52=1 python3 tests/browser.py
    DOUBLE61=1 BOTH61=1 CANVAS61=1 python3 tests/browser.py
    WRITING6=1 python3 tests/browser.py
    WRITEEDGE6=1 python3 tests/browser.py
    WRITEINK6=1 python3 tests/browser.py
    RECALL=1 python3 tests/browser.py
    TIMELINE=1 python3 tests/browser.py
    CAM46=1 python3 tests/browser.py
    CLOSED591=1 python3 tests/browser.py
    WRITING6=1 python3 tests/isolated.py
    npm run test:independent
    node tests/removal.mjs

测试使用本地讲义夹具与模拟的扩展存储。可用 D5_HTML、D5_CSS 指定 D5 讲义副本。独立构建测试会在临时目录移除可选模块。tests/native.py 需要支持扩展安装的完整 Chromium。旧界面专用断言仅供历史参考，当前回归入口以上表为准。历史架构说明放在 docs/history。
