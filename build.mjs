import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const out = 'dist/YSYX-Margin'
const dirs = fs
  .readdirSync('src/modules')
  .filter((x) => /^[a-z][a-z0-9-]*$/.test(x) && fs.existsSync('src/modules/' + x + '/module.ts'))
  .sort()
const source =
  dirs.map((d, i) => 'import m' + i + ' from "./src/modules/' + d + '/module.ts";').join('\n') +
  '\nimport {start} from "./src/app/start.js"; start([' +
  dirs.map((_, i) => 'm' + i).join(',') +
  ']);'
const plugins = []
for (const d of dirs)
  if (fs.existsSync('src/modules/' + d + '/build.mjs'))
    plugins.push((await import('./src/modules/' + d + '/build.mjs')).default)
const config = {
  plugins,
  loader: { '.css': 'text' },
  bundle: true,
  target: 'chrome120',
  charset: 'utf8',
  format: 'iife',
  legalComments: 'inline',
  banner: { js: '// Author: bluesky2637' },
  write: false,
}
const compute = await build({
  ...config,
  minify: true,
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'import {encodeNotes,decodeNotes} from "./src/data/portable.js";',
      ...(dirs.includes('daily') ? ['import {archive} from "./src/modules/daily/zip.js";'] : []),
      'const tasks={encode:encodeNotes,decode:decodeNotes,' +
        (dirs.includes('daily') ? 'daily:({files,date})=>archive(files,date)' : '') +
        '};',
      'self.onmessage=async ({data:{op,payload}})=>{try{self.postMessage({value:await tasks[op](payload)})}catch(e){self.postMessage({error:e.message||"数据处理失败"})}}',
    ].join('\n'),
  },
})
const entries = await build({
  ...config,
  define: { __COMPUTE_SOURCE__: JSON.stringify(compute.outputFiles[0].text) },
  stdin: { contents: source, resolveDir: process.cwd(), sourcefile: 'registry.js' },
})
const actions = dirs.filter((d) => fs.existsSync('src/modules/' + d + '/action.js'))
const background = [
  'import "./src/background/worker.js";',
  ...(dirs.includes('writing')
    ? [
        'import {setSerializer} from "./src/vault/format.js"; import {portableMarkdown} from "./src/modules/writing/schema.js"; setSerializer(portableMarkdown);',
      ]
    : []),
  ...actions.map((d) => 'import "./src/modules/' + d + '/action.js";'),
].join('\n')
const worker = await build({
  ...config,
  stdin: { contents: background, resolveDir: process.cwd(), sourcefile: 'actions.js' },
})
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })
fs.writeFileSync(out + '/margin.js', entries.outputFiles[0].contents)
fs.writeFileSync(out + '/worker.js', worker.outputFiles[0].contents)
const archive = await build({ ...config, entryPoints: ['src/vault/archive.js'] })
fs.writeFileSync(out + '/archive.js', archive.outputFiles[0].contents)
const options = await build({ ...config, entryPoints: ['src/vault/options.js'] })
fs.writeFileSync(out + '/storage.js', options.outputFiles[0].contents)
for (const file of ['storage.html', 'storage.css'])
  fs.copyFileSync('src/vault/' + file, out + '/' + file)
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'))
if (dirs.includes('vocabulary'))
  fs.cpSync('src/modules/vocabulary/dictionary', out + '/ecdict', { recursive: true })
if (actions.some((d) => d === 'cambridge' || d === 'recall')) {
  manifest.action = { default_title: '讲义页边笔记 · 切换回看或带回选中的剑桥释义' }
  manifest.permissions.push('activeTab', 'scripting')
  for (const d of actions) {
    if (!fs.existsSync('src/modules/' + d + '/reader-entry.js')) continue
    const reader = await build({
      ...config,
      entryPoints: ['src/modules/' + d + '/reader-entry.js'],
    })
    fs.writeFileSync(out + '/' + d + '.reader.js', reader.outputFiles[0].contents)
  }
}
fs.writeFileSync(out + '/manifest.json', JSON.stringify(manifest, null, 2))
for (const f of ['使用说明.txt', 'THIRD-PARTY.txt', 'LICENSE', 'NOTICE', 'PRIVACY.md'])
  if (fs.existsSync(f)) fs.copyFileSync(f, out + '/' + f)
for (const d of dirs)
  if (fs.existsSync('src/modules/' + d + '/NOTICE.txt'))
    fs.copyFileSync('src/modules/' + d + '/NOTICE.txt', out + '/' + d + '-NOTICE.txt')
console.log('已构建 ' + out + ' · ' + dirs.join(', '))
