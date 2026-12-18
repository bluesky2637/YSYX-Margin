import { build } from 'esbuild'
import fs from 'node:fs'
import { sections } from '../src/modules/writing/guide.js'
const { outputFiles } = await build({
  stdin: {
    contents:
      "import {mountGuide} from './src/modules/writing/guide.js';mountGuide(document.querySelector('main'))",
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  charset: 'utf8',
  minify: true,
})
const css = fs.readFileSync('src/modules/writing/guide.css', 'utf8')
const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Markdown 语法手册 · YSYX Margin 7.3.0</title>
<style>*{box-sizing:border-box}body{margin:0;background:#eef4f2;color:#1a423e;font:16px/1.6 system-ui,"Microsoft YaHei",sans-serif}header,main{width:min(1060px,100%);margin:auto;padding:26px clamp(16px,4vw,42px)}header{padding-block:38px 22px}header span{font-weight:650;font-size:13px;color:#147062;letter-spacing:.06em}h1{margin:8px 0 5px;font-size:clamp(26px,4vw,36px);line-height:1.3;letter-spacing:-.03em}header p{color:#4c6764;margin:6px 0;font-size:15px}main{background:white;border:1px solid #dce8e4;border-radius:18px;margin-bottom:50px;padding-top:8px}
${css}
.md-book .md-find{top:0}@media print{body{background:white}main,header{padding:0;border:0}.md-find,.md-copy{display:none}.md-book pre{white-space:pre-wrap}.md-book section{display:block}}
</style>
<header><span>YSYX MARGIN　/　7.3.0　 ·　bluesky2637</span><h1>Markdown 语法手册</h1><p>用访存、指令跟踪和代码笔记练习。共 ${sections.length} 组，可搜索、复制示例或打印。</p></header><main></main>
<script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></html>`
fs.writeFileSync(process.argv[2] || 'Markdown-YSYX-7.3.0.html', html)
