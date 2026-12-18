import { readdirSync, statSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
const suites = [
  'tests/display.test.mjs',
  'tests/core.test.mjs',
  'tests/workbench.test.mjs',
  'tests/services.test.mjs',
  'src/surfaces/regions.test.mjs',
]
for (const d of readdirSync('src/modules')) {
  const dir = 'src/modules/' + d
  if (!statSync(dir).isDirectory()) continue
  for (const f of readdirSync(dir)) if (f.endsWith('.test.mjs')) suites.push(dir + '/' + f)
}
const result = spawnSync(process.execPath, ['--test', ...suites], { stdio: 'inherit' })
process.exitCode = result.status ?? 1
