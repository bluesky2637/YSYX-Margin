# 讲义页边笔记 · YSYX 5.9.1

制作者：bluesky2637


本目录是开发源码。直接安装请用发布包，操作见《使用说明.txt》。项目用 TypeScript 声明模块接口，JavaScript 实现共享服务，esbuild 生成 Manifest V3 扩展。建议使用 Node.js 22 或 24。

## 构建与检查

```sh
npm ci
npm run check
npm test
npm run build
node tests/removal.mjs
```

选择 `dist/YSYX-Margin` 加载扩展。构建器只清理这个输出子目录。更新后在扩展管理页重新加载，再刷新讲义。修改前导出本地备份。旧版 1、2 的数据不迁移。

## 5.9.1 讲义搜索快捷键

在 `sites/ysyx/shortcuts.js` 统一处理站点快捷键冲突。输入框中的斜杠在 ShadowRoot 冒泡阶段停止向外传播，浏览器仍执行原生输入。工作区可单独关闭阅读时的斜杠搜索。运行 `SLASH591=1 python tests/browser.py` 检查模拟的讲义全局搜索监听器、键盘录入和快捷键设置。

## 5.9 正文留白宽度

- 卡片模块通过 `paperWidthLabel` 声明独立设置。显示设置在初始化时合并 `fieldsFor` 返回的字段，表单和本地偏好共用同一份定义。未声明的普通新卡跟随组默认值。
- `space/layout/CardWidth.js` 解析组默认值和类型偏好，创建时记录相对宽度 `layer.widthMode`。保留 `layout.width` 以便恢复像素宽度。旧记录没有此字段，继续沿用之前的尺寸。
- `PaperLayout` 在布局时读取卡片已保存的规则。它和 `Placement` 共用 `widthFor`，找空位时预留实际显示宽度。配对、固定网格和手写比例独立处理。单列铺满复用一列网格，恢复只需取消父留白上的整理模式。
- 新增浏览器场景 `WIDTH59` 和 `MOVE59`，覆盖宽度、窄屏、恢复、拖角、单词卡移入。已有固定尺寸场景显式选择原始宽度。

## 5.8 文字卡可选标题与图片

- `src/data/title.js` 提供标题读取和校验。文字卡、留白共用这些方法，长度限制和标题编辑界面由各模块决定。卡片通过可选的 foldTitle 接口提供收起后的标题。
- `src/modules/text/pictures.js` 在一张卡里交替显示原生文本框和图片。文字编辑器按需读取编辑快照、等待附件载入、提交变更。没有插图时仍用原来的单文本框。
- `src/data/pictures.js` 处理图片格式、文件读取和段落拆合。payload.text 保留可搜索的正文，payload.pictures 按顺序保存分隔换行的 UTF-16 下标及文件名。图片与 assetIds 一一对应，备份恢复重新分配附件编号不影响图文顺序。
- `src/background/worker.js` 将新图片和笔记修改一起提交。只改标题或正文时复用图片。每日导出按顺序写入正文和附件。
- `RICH58=1 python tests/browser.py` 覆盖插图、剪贴板、标题、折叠、刷新、索引、附件备份恢复、导出以及移除全部图片。触控模拟加 `TOUCH52=1`。测试环境见下一节。

## 5.7 长留白快捷栏

正式扩展在「更多 → 显示设置 → 留白 → 长留白快捷栏」提供自动显示、只显示加号和关闭三档。

- `src/modules/space/follow.js` 给所有正文留白提供一条浮动快捷栏，按帧合并滚动和尺寸变化。顶部操作区离开视野后才显示，收起或离开时移除。启用门槛为留白高度达到 520 像素与视口高度 65% 中较小的值。模块停用时取消刷新并清理节点。
- `src/sites/ysyx/site.js` 负责导航栏高度。工作区通过可选服务提供自己的顶栏下沿。留白无需查找工作区的 DOM 或猜测网站导航高度。
- `toolbar.js` 的 paperCreators 给原工具栏和浮动入口共用卡片注册表、文件选择器及手写入口。`src/surfaces/creators.js` 统一处理编辑器提交和可选模块，不为文字、图片或代码各写一套流程。
- `Point.autoStart` 表示本次自动排放的起点，单位为留白内容区中的 CSS 像素。只在创建时传递。`layout/Placement.js` 在起点及以下查找安全位置，并交给已有坐标映射处理展开高度。找不到空间会排到下方。固定网格按最后一行追加。旧卡布局和备份格式不变。
- `FOLLOW57=1 python tests/browser.py` 覆盖正文留白中途添加、图片选取、手写与加高、快捷栏开关、折叠和 390 像素工作区。加 `TOUCH52=1` 可模拟点击触控。浏览器测试需先构建，设置 CHROMIUM_SHELL、D5_HTML 和 D5_CSS 指向 Chromium、D5 讲义和样式的本地副本。

## 5.6 代码实时预览

打开代码卡就能编辑并看到语法颜色和行号。在「更多 → 显示设置 → 代码 → 编辑时预览」可选择高亮和行号、仅行号或关闭。自动模式要等到有足够的语法特征才能识别。短片段可直接选择 C、C++、Verilog、SystemVerilog 等。

- `src/modules/code/source.js` 给阅读和编辑提供同一套行号、语言检测和着色方法。只通过文本节点和 span 展示源码，核对渲染结果与原文完全一致。语法模块缺失或着色失败时显示原文。
- `src/modules/code/live.js` 单独管理编辑预览、输入法状态、滚动同步和定时器。输入、选区和复制仍然由原生输入框处理，预览层不接收点击，也不参与读屏和存储。
- `src/surfaces/editor.js` 只调用编辑扩展可选的 refresh / dispose 方法。普通输入、Tab 缩进和接受补全走同一条更新路径。语法高亮与补全仍可分别停用。
- 普通片段按帧刷新。超过 12000 字符时暂停输入约 100 毫秒后着色，超过 80000 字符时跳过着色。中文组词期间临时显示原文。
- `LIVE56=1 python tests/browser.py` 检查编辑态的 C、SystemVerilog、中文注释、撤销、行号、两轴滚动、显示设置和放大编辑。可加 `TOUCH52=1` 模拟触控。需先构建并准备浏览器测试环境。

## 5.5 左右留白工作区

「更多 → 左右留白」和「更多 → 显示设置 → 工作区」指向同一组显示偏好。原始布局为初始值。使用上方的专注阅读按钮仅切换当前页面的临时状态。显示设置中的选择应用于同一浏览器的其他讲义页。左右栏宽度按侧独立保存，双击分隔线恢复上次拖动之前的宽度。

| 代码 | 职责 |
| --- | --- |
| `src/modules/workspace/WorkspaceManager.js` | 连接阅读模式、站点适配器与布局服务，管理定位和清理 |
| `ViewportAdapter.js` | 根据文档可用宽度、方向、用户指定宽度计算正文及左右栏，不访问页面元素 |
| `RegionManager.js` | 处理页面水平偏移、左右栏命中与居中 |
| `ResizeController.js`、`widths.js` | 指针捕获、取消、键盘调整、双击恢复和栏宽存储 |
| `CollapseController.js` | 手动收起、竖屏自动切换与临时专注状态 |
| `controls.js` | 工作区工具栏与分隔线，通过已有卡片创建接口派发动作 |
| `src/sites/ysyx/workspace.js` | 管理讲义专用样式。停用后移除属性及样式表 |
| `src/surfaces/MarginLayout.js` | 自动卡片在所属页边排放。调用与正文留白共用的 stackRegion 算法 |

页边卡使用原有段落锚点和 `layout.side`。切换布局、拖分隔线和收起侧栏只改变展示，不批量改写卡片位置。中间仍由正文留白的 PaperLayout 与 LayoutManager 管理。代码卡通过 `stretchInMargin` 选择自动跟随栏宽。手动移动或调整卡片后，按手动宽度显示，选「设置 → 自动排列」可恢复跟随。顶部的「＋」通过 creatorButtons 复用文字、图片和代码模块。卸载 workspace 目录后仍可构建原始布局。

### 离线体验与测试

- `WS55=1 CHROMIUM_SHELL=/path/to/chromium-headless-shell python tests/browser.py` 检查布局、折叠、调宽、刷新与横向平移。另加 `TOUCH52=1` 可模拟双击触屏。
- `WSMEDIA55=1` 检查图文、手写、关联、索引和正文留白。在模拟扩展接口下运行，可用 `D5_HTML` 和 `D5_CSS` 指定本地 D5 讲义样本。
- `npm test` 运行单元测试，`node tests/removal.mjs` 逐一移除可选模块并重新构建。

## 5.4 正文留白与问题标题

点击「留白」或铅笔可改名。保存后，点题目切换答案。也可以在收起时改名。用索引搜题目时只定位到留白，选中内部某张笔记才展开它。

| 代码位置 | 职责 |
| --- | --- |
| `src/surfaces/region-collection.ts` | 依照记录 ID 和段落节点建立、更新和销毁区域，给每个区域分配它的子记录 |
| `src/surfaces/title-editor.js` | 通用标题输入、中文输入法处理、保存和取消。由调用方提供保存函数 |
| `src/surfaces/disclosure.js` 与 `src/app/folding.js` | 共用折叠按钮与状态变更，提交编辑后再折叠 |
| `src/modules/space/module.ts` 与 `service.ts` | 注册模块，通过 RegionService 向应用提供定位、测量和排版 |
| `space/frame.js` | 在正文插入占位节点并测量标题、正文和工具栏。交互元素放在 Shadow DOM |
| `space/content.js` 与 `commands.js` | 验证高度和题目、生成索引摘要、提交更新 |
| `space/heading.js` 与 `toolbar.js` | 题目、改名、展开和内容操作 |
| `space/layout/PaperLayout.js` | 为每块留白隔离布局策略、配对和测量结果。新建摆放与展开方式独立 |
| `space/layout-panel.js` 与 `pairs.js` | 选择布局、创建与解除双列配对 |

扩展布局时，先确定变化发生在哪一层。调整题目样式只需修改标题和样式文件。新增排列方式时，在 `layout/LayoutManager.js` 注册策略并补齐对应选项。5.5 的两侧工作区通过页边坐标接入，正文留白区域优先响应命中。

在项目根目录运行 `TITLE54=1 CHROMIUM_SHELL=/path/to/chromium-headless-shell python tests/browser.py`。测试包含改名、编辑取消、调整高度、收起时改名、撤销、索引定位、窄屏换行和备份恢复。加 `TOUCH52=1` 可模拟触屏。测试使用本地讲义样本和模拟扩展接口。

## 5.3 代码卡

- `src/modules/code/toolbar.js` 生成语言选择器和代码工具。工具栏按卡片宽度适配，语言标识、关联摘要都可以缩短。语言的存储值与语法模块保持一致。
- `src/surfaces/card-actions.js` 提供文字与代码共用的更多按钮、图标和键盘关闭逻辑。`cards.js` 统一执行卡片操作，编辑中点击操作按钮会先保存，避免提前重绘中断点击。
- `src/modules/code/style.css` 负责深色代码区、滚动条、行号和拖动区。原有布局和存储格式不变。
- 运行 `CODE53=1 CHROMIUM_SHELL=/path/to/chromium-headless-shell python tests/browser.py` 检查单行工具栏、固定行号、语言切换、复制、折叠和还原。另设 `TOUCH52=1` 可模拟触屏。

## 5.2 文字编辑器

文字卡编辑时只显示一行格式工具。编辑区、保存提示和拖动区共享卡片边框。点击「···」可显示原有卡片操作。原来的正文样式、卡片坐标、双列布局和存储格式保留。

- `src/modules/text/format.js` 生成格式按钮，处理选区、快捷键、重复点击取消格式和更多操作。仍用 **、== 和反引号存储格式。
- `src/modules/text/style.css` 只改变文字编辑区域的外观。按卡片实际宽度调整工具间距、显示对勾，保持工具栏高度稳定。放大编辑时在对话框中显示保存状态。
- `src/surfaces/editor.js` 共用输入与保存逻辑，公开保存状态供各模块呈现。保存期间继续输入会保留编辑中提示。
- `npm test` 覆盖文字选区与格式切换。运行 `EDITOR52=1 CHROMIUM_SHELL=/path/to/chromium-headless-shell python tests/browser.py` 检查 145 至 260 像素下的编辑布局、格式、保存与放大编辑。可另设 `TOUCH52=1` 模拟触控设备。扩展接口由测试脚本模拟。

## 5.1 新建摆放与展开避让

「更多 → 显示设置 → 留白」提供两组独立设置。也可以从留白右上角的布局菜单打开「新建与展开设置」。新建默认找空位，预览缩放和自动排放默认关闭。已有卡片展开默认整体腾位。单块留白的策略可以覆盖全局展开偏好。

| 模块 | 调用时机与职责 |
| --- | --- |
| Placement.js | 新建时通过 RegionService.prepare 接收留白里的可见矩形。自动排放优先，关闭后按找空位开关决定搜索或追加。计算结果保存在新卡片上。手动落点和手写优先。 |
| PairLayout.js | 将选中的两张卡片映射到等宽栏位。配对信息保存在父留白上，一次撤销可还原。移动或拖角后该成员的定位标识改变，原配对不再约束它。窄屏堆叠在展开计算后执行。 |
| pairs.js | 选择两张、交换顺序、提交和解除手动配对。已启用整块网格时先恢复原布局。 |
| LocalLayout.js | 只对被新增高度覆盖且横向相交的下方卡片寻找新位置，绕过固定卡片。 |
| Geometry.js | 共用参考高度、旧版自动卡片坐标、列宽、间距、坐标反算。各展开策略互不导入，新增摆放也不依赖具体展开策略。 |

宽度门槛为留白内部 538 CSS 像素，两列最小各 260 像素，间距 18 像素。找空位时新卡高度尚未确定，因而只搜索下方畅通的空位。允许缩放时可把宽度降到 220 像素（原宽更小时沿用原宽），预览高度上限为视口高度的 42% 与 440 像素中的较小值。手动高度优先。原文、源代码及图片文件不因预览而改变。

运行 `PAIR51=1 CHROMIUM_SHELL=/path/to/chromium-headless-shell python tests/browser.py` 回归自动摆放、手选配对、局部避让、撤销、刷新、窄屏、拖动和缩放。使用 Playwright 和模拟扩展接口。可通过 D5_HTML、D5_CSS 指定讲义副本。

## 5.0 布局和放大阅读

留白以「整体腾位」为默认策略。卡片的展开状态、原始位置和布局策略分别保存。原 4.9.1 的逐卡避让算法和阈值开关已经移除。备份继续使用第 3 版格式。旧记录不需要批量重写。

| 文件 | 输入和职责 |
| --- | --- |
| src/modules/space/layout/Geometry.js | 区域局部坐标、行容差、内容底部和插入区域的正反向坐标转换 |
| src/modules/space/layout/FreeLayout.js | 保留手动摆放的位置，自动卡片沿用空位计算 |
| src/modules/space/layout/FlowLayout.js | 根据实际高度和参考高度求增量，按行插入空间，下方保留原有相对位置 |
| src/modules/space/layout/GridLayout.js | 根据宽度分配单列或双列，按行最高卡片确定下一行起点 |
| src/modules/space/layout/LayoutManager.js | 模式选择、按留白隔离的临时坐标、测量前的宽度限制、参考高度与反算接口 |
| src/surfaces/FocusView.js | 独立对话框使用现有的内容节点和编辑器，原位留等高占位。退出恢复预览滚动位置 |

### 接入流程

1. 模块通过 `RegionService` 提供区域能力。空间模块关闭时，卡片回退到原有的页边显示。内容模块无需识别具体布局名。
2. `surfaces/layout.js` 先让策略限制显示宽度，再按留白 ID 分组测量。每个策略接收局部矩形，返回按 ID 索引的坐标、内容底部、插入带。应用结果后，留白模块调整正文占位高度。
3. 首次展开或调高时，`layout.layer.rest` 随操作写入当前卡片。每一行只取最大正增量，位置每次从原坐标重算。手动卡片位于同一扩展行的判断使用顶部差值小于 24 CSS 像素。下方原本存在的重叠会保留。旧记录首次打开时不推断原来的收起高度。
4. 新增、拖动、手写使用逆变换。落在新腾出的空间内时，`layer.inset` 记录该带内的相对偏移。调整尺寸要减掉临时位移，避免累积。自动放置继续由已有的占位规则决定基础位置。
5. `layout.arrangement` 是可选的单块留白偏好。`layout.grid` 只指定一个可撤销的整理视图，取消整理后使用先前的方式或最新的全局默认值。切换布局不批量写入子记录。
6. 支持 `heightControl` 的文字和代码预览共用放大阅读。保存失败时保留对话框。新增布局只需实现 arrange，按需实现 width、reference、project 和 fixed 并注册到 LayoutManager，补充布局菜单选项和测试。

### 验证

- `npm test` 包含 src/modules/space/layout.test.mjs，覆盖 200 到 800 像素的位移、同排多卡、独立留白、多段坐标逆变换、网格与还原。
- `LAYOUT50=1 CHROMIUM_SHELL=/path/to/chromium-headless-shell python tests/browser.py` 复现旧版混排、整体平移、父项折叠、刷新、切换模式、窄屏、放大编辑和调整高度。可传入本地讲义 D5_HTML 和 D5_CSS。浏览器回归使用 Playwright 和模拟扩展接口。
- `node tests/removal.mjs` 验证移除可选模块后的构建、类型检查与单元测试。

## 4.9 的折叠与恢复

举例来说，留白 A 里的文字已收起，代码已展开。收起 A 时只写 A 的 `layout.collapsed`。展开时可直接读取两张卡片各自的最新状态。无需保存子项列表或重放子项快照，也就不会覆盖另一标签页刚改过的排版。旧的留白记录缺少该字段时默认展开。继续使用第 3 版备份格式。

| 职责 | 实现 |
| --- | --- |
| 保存折叠状态 | `src/app/folding.js` 等待编辑结束后重读最新记录，按 ID 合并进行中的请求。模块调用 `c.setFold(id, collapsed)`。共用记录更新、撤销和跨标签通知。 |
| 开关与无障碍 | `src/surfaces/disclosure.js` 提供按钮、动作文字和 aria-expanded。卡片和留白共用该控件。 |
| 识别子项 | `src/surfaces/cards.js` 通过已注册的 regions 服务读取父记录。保留已挂载子项，首次加载已收起区域时推迟渲染。 |
| 布局 | `src/surfaces/layout.js` 跳过隐藏子项的尺寸测量、占位和连线。留白模块决定正文占位高度、工具栏和可放置区域，收起时禁用放置。 |
| 阅读位置 | `src/surfaces/scroll-memory.js` 复用 heightControl 声明的预览区域，按 ID 缓存横纵滚动像素值。扩展本地键以 margin3:scroll: 开头，独立于笔记和备份。 |
| 定位 | `src/app/start.js` 先打开所在留白，再定位目标。停用留白模块仍沿用页边回退，重新启用时恢复。 |

新增卡片只需沿用已有的创建和渲染接口。可调高的卡片声明 heightControl 后会自动获得预览滚动记忆。折叠容器本身无需了解文字、代码、图片或画笔的渲染细节。

用 `FOLD49=1 CHROMIUM_SHELL=/path/to/chromium-headless-shell python tests/browser.py` 可复测混排、滚动、撤销、刷新、索引定位、修改折叠组合、编辑保存、多块留白和窄屏。PAPER=1 同时覆盖正文和留白两种手绘。测试使用 Playwright，可通过 D5_HTML 和 D5_CSS 指定本地讲义副本。浏览器回归模拟扩展接口。

## 4.8.1 的文字框高度

文字与代码复用同一个尺寸处理流程。模块只声明 heightControl 的预览选择器和可选最小值。cards.js 在预览中定位内容，editor.js 在编辑时绑定输入框，layout.js 负责拖动和保存。只固定内容区域，切换编辑与预览时工具栏的高度可以变化。尺寸边界和校验由 data/viewport.js 提供。

- TEXT481=1 验证普通文字与段间留白内的文字、缩放、编辑、长文滚动、自动高度、窄屏及刷新。CODE41=1 检查代码框。PAPER=1 还覆盖内容超出初始留白高度后继续加高。
- 存储结构不变。4.8.0 验证器不接受低于 72 px 的固定高度，包含这类记录的备份请用 4.8.1 或后续支持版本导入。

## 4.8 的共用服务

阅读《YSYX-Margin-4.8-Architecture.md》查看 16 个模块的职责、实际验证和剩余问题。留白固定在正文段落后。4.7 的页边留白仍保留原有记录和内容，展示时转为段间留白。已有文字、图片和手绘可以照常放在页边。

- 新卡片以 create(save, content) 创建。通过 save(payload, asset) 保存，位置、原文关联、宽度和批量图片排布由公共服务负责。旧版第三方模块若直接使用 create(point)，应按下方示例修改。笔记存储格式不变。
- `app/inputs.js` 负责分发，`app/creation.js` 处理粘贴和单次创建，`app/targets.js` 解析位置，`app/records.js` 负责写入与历史恢复。卡片界面在 `surfaces/cards.js`，公共面板在 `surfaces/panels.js`。
- `app/contributions.js` 给命令、服务、选区动作和刷新回调绑定生命周期。模块可声明 styles。类型签名见 `contracts/index.ts`。未启用的可选服务可能返回 undefined。
- 每一条释义可在浮窗、编辑器和管理页独立移入回收站，支持撤销删除。站外回看只读。索引和回收站共用恢复操作。
- 独立运行浏览器回归可使用 INLINE48=1、ADDON48=1、ERASE47=1。ADDON48 会在临时副本中新增测试卡片，不修改原目录。

## 4.6 的样式与查词

- src/data/mark-style.js 提供六位 RGB、可选线型、透明度与线宽校验及 CSS 生成。display.js 支持任意合法 RGB 颜色。原文高亮按样式归组，每组一个 Highlight。快捷色按槽位读取，custom 独立保存。标记来源可通过 mark.<模块名> 提供专属外观。手绘的挂点独立于笔迹，SVG 和每日导出共享 dashArray。
- src/background/actions.js 注册扩展图标动作与后台命令。cambridge 模块提供 dictionary.lookup，vocabulary 通过可选能力挂载入口。每个字典标签页在 storage.session 中临时对应一个讲义页、词卡 ID 和词语，不存放选中的释义。点击图标只读取该标签页的选区，原页面再校验并等待用户确认。未对接剑桥的付费数据接口。接口说明见 https://dictionary.cambridge.org/develop.html 和 https://dev.eim-ciip-cambridge.org/api/faq 。
- 浏览器测试 STYLES46=1 检查标记渲染、自定义单条、三种标注重叠、手绘和导出。CAM46=1 通过模拟标签页和选区回传验证配对、追加、覆盖和关闭。单元测试还验证多标签页、失效和超时。不包含在线剑桥、真实浏览器按钮或平板验收。

## 4.5 的多次理解与代码联动

- 每次新理解单独保存为 recall 记录。后台写入 createdAt，修改保留创建时间，contentAt 仍表示内容最后变动的时间。无创建时间的记录按 contentAt、updatedAt 的顺序回退。索引和每日导出继续使用现有记录。没有存储新旧记录之间的链，删除一条不会破坏同词其他记录。
- src/anchors/anchors.js 的 fromRange 对鼠标点击命中的 DOM Range 和手动选区使用同一套段落与偏移算法。src/modules/recall/composer.js 管理新增、带入旧稿、修正、另存，只有明确修正才更新指定 ID。timeline.js 提供浮窗排版、创建时间排序和偏好声明。terms.js 按词语归组。attachments.js 使用同页显式关联边读取代码。站外只读脚本未启用代码和文字关联收集。
- src/app/workbench.js 在底栏点添加时获取当前选区目标。确认创建后才解析到高亮 ID。src/modules/relations 管理关联、代码筛选、匹配反馈和默认行为。feedback.js 通过选择器能力与 CSS Highlight API 实现双向提示，关闭后随模块清理。代码标题只提供 data-card-meta 插槽。代码模块不导入高亮、关联或释义模块。
- 测试入口为 tests/browser.py。TIMELINE=1 验证跨页新增、修正、另存和单条代码绑定。OCCURRENCE=1 验证同一页多个 MMIO 位置（需要含至少两处 MMIO 的 D5_HTML）。CODELINK=1 验证底栏添加、已有代码、解除、双向提示及跨章节代码预览。测试使用本地讲义副本，浏览器模拟扩展接口。
 
## 4.4 的显示偏好

- 「更多 → 显示设置」聚合已启用模块声明的 display 字段。模块提供选项、默认值、预览函数和简要说明，通用面板负责生成控件。单个模块通过 c.display() 读取自己的显示值。
- src/data/display.js 按字段保存到扩展本地存储。键名遵循 margin3:display:模块名:字段名，使用白名单校验和串行写入。监听本地变更，通知其他标签页。偏好独立于记录、撤销栈、每日导出及备份。停用模块后保留设置。
- src/modules/vocabulary/view.js 渲染词卡，原文和操作展开状态仅作用于当前卡片视图。读音来自可选的 speech.english 能力。src/modules/relations/view.js 渲染关联提示。卡片可预留 data-card-meta 元素放置紧凑数字，其他普通卡片在顶部显示短摘要。固定比例图片与笔迹只使用操作栏。移除关联模块不影响释义和原文。
- 在 tests/browser.py 前加 PREFS44=1 可验证字号、四种原文模式和四种关联模式、隐藏后的管理入口、刷新、跨标签页通知、分组恢复默认和 360 px 窄屏。tests/display.test.mjs 覆盖无效值、存储写入失败与多模块隔离。

## 4.3 的每日导出与关联提示

- 每个内容模块可通过静态 journal(n) 提供文档内容，暂时停用显示时依旧可导出。普通文字默认使用 payload.text 或 summary。留白返回 null。新增类型可复用 text、highlight、code、image、drawing 等输出形式。物理移除模块后，未知类型仅能回退到正文或摘要。
- src/modules/daily/module.ts 管理菜单、快捷键与下载。collect.js 按本地日历日筛选、建立原文与同日关联、生成附件。render.js 输出无页面脚本的 HTML 和 Markdown。zip.js 用 ZIP32 STORE 封装 UTF-8 名称和二进制内容，保留图片原始字节。文件数须少于 65535，总大小须小于 4 GiB，实际容量还受可用内存影响。
- src/data/strokes.js 由绘图和导出共用。src/data/links.js 由关联界面和日记共用。删除 daily 模块不会影响原有备份或关联。删除 relations 后仍能读取已保存的关系数据。关联面板提供管理和跳转。
- 后台新建记录时写入 contentAt。合并时仅在正文载荷或附件编号变化时推进该字段。旧记录首次遇到布局变更时保留旧 updatedAt 作为内容时间。现有升级路径保持第 3 版 JSON。以当前保存的每条记录为准，无法重建旧版的逐日完整历史。
- 导出只收录已保存记录。当前编辑器会先提交，随后重新读取本机记录。各页按内容时间排序。手绘输出 SVG，图片保留原始编码，附件缺失时保留条目并提示编号。ZIP 用于阅读与整理，原有导入功能仍只接收完整备份 JSON。

## 4.2 的扩展点

- 模块使用 c.onSelection 注册选区动作。浮条按 matches 和 order 组合多个动作。原有 run 回调接收已保存的高亮。新增 invoke 回调接收选区锚点和已有标记，提交前无须创建额外记录。可选 hit 用于在已经保存的选区上处理单击。
- ink/links.js 独立处理原文短划线及点击。手绘记录的 extensions.quote 保存选区，笔迹自身的 anchor 和 layout 仍决定图形摆放。无可用选区时退回普通标签。取消画图不生成空记录。卡片通过可选的 parked 决定折叠后是否需要保留标签。
- recall/terms.js 将所有讲义里同一词条的个人记录分组，用前缀树匹配较长词优先。reader.js 按文本节点建立 Range 并用 CSS Custom Highlight API 绘制点线，无需改写原文。每次扫描最多约一百万个字符和 3500 处命中，超过时可能遗漏后文。正文跨段、同义词、词形变化、已有 Shadow DOM 内部内容不作匹配保证。
- recall/module.ts 接入选区与保存服务。释义使用普通版本 1 记录及范围锚点，沿用原有导出、回收站与索引。讲义端可聚合已有高亮直接关联的短语笔记。站外阅读器只向界面传递主动记录的定义和英语卡。点线开关保存在浏览器扩展本地存储，不在笔记备份中。
- 站外只读阅读器由 recall/action.js 响应扩展图标点击，在用户指定的普通页面临时运行 recall/reader-entry.js。构建器按模块目录发现 action.js 及对应 reader-entry.js，生成 action、activeTab、scripting 配置和独立入口。recall 与 cambridge 共用浏览器按钮。两者都移除并重建后才会移除 activeTab 与 scripting。只关闭界面模块可以保留数据，已安装包的权限声明保持不变。后台笔记写入仍限讲义站点。

## 4.1 的模块边界

- vocabulary 通过 `c.onSelection` 注册按条件出现的选区动作，由浮条提供精确高亮。创建时可选关联原文，已有词卡只依赖自身记录。词卡的 `keepEmpty` 允许释义暂时留空。词库为手写的简释与简单词形规则，全部随扩展打包。
- speech 提供 `speech.english`。使用语音合成 API，可独立停用。浏览器或系统可能采用在线服务。查词仅在用户点击外链时向词典提交词条。
- completion 提供 `editor.completion`。engine.js 负责前缀匹配、标识符、片段和光标位置。候选界面及监听器跟随编辑器节点释放。代码模块自身负责 Tab 回退及语言选择，编辑器第五个回调参数提交随文本共同保存的字段。
- 纵向尺寸通过卡片声明 `heightControl: { selector: ".content" }` 启用。高度写入 `layout.viewportHeight`，单位为 CSS 像素。文字可调 44 到 2400，代码可调 72 到 2400。自动高度为 null 或缺省。仅拖高度时保留所在段落、自动布局和留白区域。底栏避让当前活动手柄。
- 构建脚本继续发现模块目录。新增三个模块与原有的语法高亮、关联、留白、手写可以分开移除。

## 4.0 交互与命令

详见同目录 YSYX-Margin-4.0-Design.md。命令改用对象声明，旧版模块调用签名已移除。第 3 版存储格式继续使用。

- 新建对象用 `c.card({quickLabel,create,order,...})`，自动加入创建列表。其他动作通过 `c.command({id,label,order,group,keywords,run})` 注册。group 为 insert、primary 或 more。只有 insert 的 run 应依赖传入的段落位置。
- `src/app/actions.js` 汇总排序、搜索和粘贴目标优先级。`src/app/workbench.js` 负责底栏、段旁菜单、指定目标与命令搜索。编辑器保留原生输入。`src/data/history.js` 合并同一编辑会话的连续修订。
- 底栏保留两个常用入口，另有一个可收起的快捷位。新增一般功能用 more，卡片创建直接走 insert。为避免改动用户熟悉的顺序，新模块应排在已有常用动作之后。

## 段间留白和正文笔

- src/modules/space 负责留白记录、空白占位、工具栏、增减高度、容纳卡片以及资源释放。占位元素不含文字，讲义适配器会排除它，不改变原文标记的文本偏移。
- src/surfaces/regions.js 负责区域坐标、绘图缩放和自动避让。layout.layer 为空时使用旧版页边布局，layer.id 为空时相对正文绘制，否则按留白记录 ID 定位。卡片和留白各自保留独立的存储记录。没有对应区域时回到页边。
- 留白通过 creators() 获取文字、图片、代码入口。手写模块提供 centralPen，移除手写模块时工具栏自动减少一个按钮。正文笔与页边笔共享笔迹序列化、撤销、重做、擦除和渲染。
- 在独立测试环境设置 PAPER=1 可检查插入、真实段落间距、图片粘贴、长代码、拖动移入移出、正文与留白手写、窗口变化、停用、删除撤销和备份恢复。

## 关联与布局

3.0 的存储前缀和 JSON 版本保持不变。新增的 relations 模块在一端的 extensions.relatedIds 保存对方编号，按页建立双向索引并去重。删除目标只会让这条关联暂时不可见，恢复后可重新访问。解除操作仅更新引用字段。手动移动、改变记录绑定的段落和管理关联相互独立。

注册卡片时声明 quickLabel 和 create 即可出现在「本页关联」的创建列表。create 接收 save 回调。保存时公共服务会解析关联来源的真实段落并填入引用编号。图片异步选取完成后再次检查目标是否仍在本页。通过 c.use('relations') 获取可选关联能力。

代码标题栏、行号和编辑器内的手柄共享指针拖动逻辑。宽屏沿用原有左右留白坐标，窄屏仅在手动移动或缩放时写入 layout.compact。自动排列和重新关联原文会重置两套手动位置。

## 增删模块

仅需暂停某项功能时用「更多 → 模块与备份」。要精简发布包，在源码副本中删除相应的 `src/modules/<id>/` 目录后重新构建。恢复时放回同名同 ID 的目录。删除目录不会主动清理用户数据。避免把旧 ID 分配给无关模块。

构建器扫描所有名称符合小写英文开头、只含小写字母、数字和短横线的目录。入口为默认导出的 `module.ts`。模块可以带自己的 `build.mjs`、`NOTICE.txt`、CSS 及以 `.test.mjs` 结尾的测试。只引入可信的本地代码。

可以在 `src/modules/question/module.ts` 放入下面的最小示例，构建后点段旁「＋ → 疑问」，就能放置可编辑的小卡片。

```ts
import type { Module } from '../../contracts'

export default {
  id: 'question',
  label: '疑问',
  description: '标记下次答疑时要问的问题',
  validate: p => typeof p.text === 'string',
  summary: p => p.text,
  activate(c) {
    const edit = n => c.editText(n, () => {})
    c.card({
      width: 220,
      quickLabel: '疑问',
      order: 70,
      create: async save => {
        const n = await save({ text: '这里为什么这样写？' })
        edit(n)
      },
      edit,
      render(body, n) {
        const div = document.createElement('div')
        div.className = 'content'
        div.textContent = n.payload.text
        body.append(div)
      }
    })
  }
} satisfies Module
```

## 修改入口

| 路径 | 职责 |
| --- | --- |
| `src/contracts/index.ts` | 模块、锚点、布局、数据和上下文类型 |
| `src/app/registry.js` | 检查 ID 和循环依赖，按依赖顺序启用，逆序清理 |
| `src/app/start.js` | 命令、输入、面板、卡片和各项服务的连接 |
| `src/sites/ysyx`、`src/anchors` | 选择正文、识别换页、对照标题与段落上下文、恢复选区 |
| `src/surfaces` | 通用编辑器、宽窄屏排版、拖动、缩放和连线 |
| `src/data`、`src/background/worker.js` | 按记录读写，分离附件、历史和开关，串行处理修改请求 |
| `src/modules/text`、`image`、`ink` | 文字格式、独立图片和可编辑的矢量笔迹 |
| `src/modules/highlight` | 通过 CSS Custom Highlight API 呈现原文标记 |
| `src/modules/code`、`syntax` | 代码卡片与可选的本地词法着色 |
| `src/modules/study`、`index` | 学习标签、搜索和跳转 |

## 接口约定

- 每个模块注册自己提供的命令、视图和服务。临时事件使用 `scope.on`，额外资源通过 `scope.add` 清理。启动失败时已注册的清理函数仍会执行。
- 必须项列在 `requires`。可选服务用 `optional` 约定初始化顺序，使用 `c.use` 读取并提供缺失时的行为。不要直接加载另一模块内部文件。
- 卡片的 `paste` 按优先级从高到低处理。read 返回 null 时交给下一项。图片、明确的代码、普通文字依次处理粘贴。保持页面输入框和笔记编辑器自己的粘贴行为。
- `kind` 来自模块 ID。通过 `c.add`、`c.update`、`c.remove` 写数据。新建模块的 payload 格式版本为 1。缺失模块的数据仍可备份。未来要支持其他版本时，需要同步扩展版本检查和迁移逻辑。
- 锚点和布局分离。拖动保留原段落，重新关联才更换段落。自动卡片避让手动卡片，手动摆放之间允许重叠。
- 代码按原始文本存储，确认编辑后着色。超过 80000 字符时保留纯文本。C、C++、Verilog、Makefile、Bash、Python 使用 Prism 1.30.0 本地规则，SystemVerilog 共用 Verilog 规则，RISC-V 使用常见整数指令和寄存器词法规则。自动识别可能出错，可手动选语言。高亮不做语法诊断。
- `storage` 和 `unlimitedStorage` 用于本机笔记与附件。替换图片或手写内容会保留旧附件，当前没有自动空间回收。备份只带当前记录引用的附件，包括回收站。多标签页会合并不同字段的改动，正文或附件冲突会另建冲突副本，其他冲突会提示重试。

## 验证

Node 测试覆盖语言识别、重复文本、未知类型、模块清理、修改合并和后台写入。移除测试在临时副本中依次删除 recall、cambridge、speech、vocabulary、completion、space、ink、syntax、relations 和 daily，每次重新构建、类型检查及执行单元测试。

页面测试另需 Python、Playwright 和 Chromium。以下命令在源码根目录执行。两个无头测试使用内置模拟讲义，设置 D5_HTML 与 D5_CSS 可代入同一版 D5 静态网页和样式文件。CHROMIUM_SHELL 可指定本地 Chromium headless shell 路径。

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
DAILY=1 python tests/browser.py
RECALL=1 python tests/browser.py
QUOTES=1 python tests/browser.py
WORD=1 python tests/browser.py
CODE41=1 python tests/browser.py
WORKBENCH=1 python tests/browser.py
RELATIONS=1 python tests/browser.py
PAPER=1 python tests/browser.py
python tests/isolated.py
python tests/native.py
```

- `browser.py` 用打开的 Shadow DOM 驱动控件，模拟扩展存储、消息与剪贴板。检查跨段选区、精确复制、滚动与窄屏、手绘、两个标签页编辑、备份恢复、模块缺失和换页。
- DAILY=1 验证空导出、跨两篇讲义的八条记录、停用显示的图片、折叠手绘、编辑状态快捷键、菜单下载、原图和源码逐字节比对、ZIP 校验及离线 HTML 加载。
- RECALL=1 验证跨路由记录、编辑、原文定位、开关、词卡、关联笔记和站外只读入口。外站用本地替身页面注入构建脚本，检查开启与关闭前后的像素差异。QUOTES=1 检查选区手绘、折叠、多图切换和回退。
- WORD=1 用模拟语音测试口音选择、创建、复习、空释义、窄屏和独立停用。CODE41=1 检查编辑与预览的底边及下角缩放、移动、持久化、键盘和点选补全、原生撤销、Tab 回退。
- WORKBENCH=1 检查段旁创建、选区粘贴、自动切笔、搜索、连续编辑撤销、停用和窄屏换段。
- 设置环境变量 RELATIONS=1 可单独运行代码编辑与拖动、关联文件选择、关联粘贴、双向跳转、解除、模块开关、宽窄屏和备份还原测试。
- `isolated.py` 在单独的脚本环境执行原始构建产物，保留闭合 Shadow DOM，模拟扩展接口。
- `native.py` 需要完整的 Chromium 和原生扩展加载能力。通过环境变量 CHROMIUM 指定完整可执行文件。该脚本检查内容脚本与后台服务是否启动。
- 本次构建通过模块类型检查、45 项 Node 测试、删模块重建及模拟接口的无头交互测试。完整 Chromium 在测试环境创建进程通信套接字时被拒绝，未完成原生加载和真实重启验收。未在安卓平板上实测。
