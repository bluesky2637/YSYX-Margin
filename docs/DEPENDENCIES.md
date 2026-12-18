# 依赖与数据来源

本表以 7.4.1 的 [npm 锁文件](../package-lock.json)为准。按安装路径计入直接、间接运行依赖，开发工具单独管理。同一软件的两个版本分别计数。

| 上游许可 | 数量 | 组件示例 | 随包保留 |
| --- | ---: | --- | --- |
| [MIT](https://opensource.org/license/mit) | 65 | Tiptap、ProseMirror、Floating UI、Prism、fflate | 各版权和许可声明 |
| [BSD-3-Clause](https://opensource.org/license/bsd-3-clause) | 3 | diff、highlight.js 的两个版本 | 版权、条件与免责声明，不暗示原作者背书 |
| [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) | 1 | Dexie 4.4.7 | 许可全文和独立 NOTICE。后续若修改上游文件，在相应文件标明修改 |

[THIRD-PARTY.txt](../THIRD-PARTY.txt) 收录运行依赖的许可文本。根目录 [NOTICE](../NOTICE) 保留 Dexie 的原始声明。构建时两者与项目 LICENSE 一并进入扩展目录。第三方组件按各自条款提供。

## 英汉词典

本版保留 [ECDICT](https://github.com/skywind3000/ECDICT) 的 128 个离线分片，含 399,485 个可查键（包括词形）。[来源、改动和上游 MIT 声明](../src/modules/vocabulary/NOTICE.txt) 随扩展以 vocabulary-NOTICE.txt 分发。分片摘要记录在 [dictionary/index.json](../src/modules/vocabulary/dictionary/index.json)。词库的上游来源多样，这里仅转述仓库列出的许可，不对逐条释义作独立权利保证。另见[上游关于数据的讨论](https://github.com/skywind3000/ECDICT/issues/134)。

剑桥词典通过外部网页按需查询，安装包不附带剑桥词典库。使用者自行保存的选区不随源码分发。

## 如何复核

1. 执行 npm ci，再运行 npm run notices。脚本核对已安装包的版本、锁文件、许可文本、单独的 NOTICE 和词典源摘要引用。
2. 运行 npm test 校验离线分片。运行 npm run package 会检查声明确实进入扩展目录，并验证 ZIP 解压后的文件。
3. [upstream/index.json](../upstream/index.json) 留存上游地址、归档名和摘要。公开源码不重复附带 npm 压缩包或 Tiptap 全仓快照。升级依赖后请先核对新条款并同步更新清单。
