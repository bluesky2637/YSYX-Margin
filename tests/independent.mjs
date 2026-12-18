import { execFileSync } from 'node:child_process'
import { mkdtempSync, cpSync, rmSync, readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'
const root = mkdtempSync(resolve('.separation-'))
try {
  for (const f of ['src', 'build.mjs', 'package.json', 'manifest.json', 'tsconfig.json', 'tests'])
    cpSync(f, join(root, f), { recursive: true })
  const remove = (key) => rmSync(join(root, 'src/modules', key), { recursive: true })
  function build() {
    execFileSync(process.execPath, [resolve('node_modules/typescript/bin/tsc'), '--noEmit'], {
      cwd: root,
    })
    execFileSync(process.execPath, ['build.mjs'], { cwd: root, stdio: 'inherit' })
    return readFileSync(join(root, 'dist/YSYX-Margin/margin.js'), 'utf8')
  }
  for (const k of ['text', 'code', 'image', 'ink']) remove(k)
  let js = build()
  assert(
    js.includes('node_modules/@tiptap/core/') &&
      js.includes('ProseMirror') &&
      !js.includes('完成手绘') &&
      !js.includes('编辑时预览'),
  )
  if (process.env.CHROMIUM_SHELL)
    execFileSync('python3', ['tests/browser.py'], {
      cwd: root,
      env: { ...process.env, WRITING6: '1' },
      stdio: 'inherit',
    })
  cpSync('src/modules/ink', join(root, 'src/modules/ink'), { recursive: true })
  remove('writing')
  js = build()
  assert(
    !js.includes('node_modules/@tiptap/') && !js.includes('ProseMirror') && js.includes('完成手绘'),
  )
  console.log('PASS separate builds with and without direct writing or independent cards')
} finally {
  rmSync(root, { recursive: true, force: true })
}
