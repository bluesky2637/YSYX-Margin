import { execFileSync } from 'node:child_process'
import { mkdtempSync, cpSync, rmSync, readFileSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'
const tmp = mkdtempSync(resolve('.test-remove-'))
try {
  for (const f of [
    'src',
    'build.mjs',
    'package.json',
    'manifest.json',
    'tsconfig.json',
    'tests',
    'test.mjs',
  ])
    cpSync(f, join(tmp, f), { recursive: true })
  for (const [key, marker] of [
    ['recall', '显示术语点线'],
    ['cambridge', '剑桥选义'],
    ['speech', '朗读没有启动'],
    ['vocabulary', '创建英语单词卡'],
    ['completion', '补全建议'],
    ['space', '移除留白'],
    ['workspace', '重置左右栏宽度'],
    ['ink', '完成手绘'],
    ['syntax', '本地识别语言并着色'],
    ['relations', '关联已有内容'],
    ['daily', '导出今天'],
  ]) {
    rmSync(join(tmp, 'src/modules', key), { recursive: true })
    const out = execFileSync(process.execPath, ['build.mjs'], { cwd: tmp, encoding: 'utf8' })
    console.log(out.trim())
    assert(!out.split(' · ').at(-1).trim().split(', ').includes(key))
    const pkg = readFileSync(join(tmp, 'dist/YSYX-Margin/margin.js'), 'utf8')
    assert(!pkg.includes(marker))
    assert.equal(
      existsSync(join(tmp, 'dist/YSYX-Margin/ecdict')),
      existsSync(join(tmp, 'src/modules/vocabulary')),
    )
    assert(!existsSync(join(tmp, 'dist/YSYX-Margin/recall.reader.js')))
    assert(
      JSON.parse(
        readFileSync(join(tmp, 'dist/YSYX-Margin/manifest.json'), 'utf8'),
      ).permissions.includes('scripting') ===
        (key === 'recall'),
    )
    assert(pkg.includes('原文高亮') && pkg.includes('复制原始代码'))
    execFileSync(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '--noEmit'], {
      cwd: tmp,
    })
    execFileSync(process.execPath, ['test.mjs'], { cwd: tmp })
  }
  console.log(
    'PASS physical removal: recall, cambridge, speech, vocabulary, completion, space, workspace, ink, syntax, relations, daily',
  )
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
