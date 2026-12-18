import fs from 'node:fs'
import { join } from 'node:path'
import { zipSync, unzipSync } from 'fflate'
import assert from 'node:assert/strict'
const root = 'dist/YSYX-Margin'
const read = path => fs.readFileSync(join(root,path))
const manifest = JSON.parse(read('manifest.json'))
assert.equal(manifest.version, JSON.parse(fs.readFileSync('package.json')).version)
const entries = {}
function collect(dir='') {
  for (const e of fs.readdirSync(join(root,dir),{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))) {
    const path = dir + e.name
    if (e.isDirectory()) collect(path+'/')
    else if (e.isFile()) entries['YSYX-Margin/'+path] = new Uint8Array(read(path))
    else throw Error('Unexpected entry: '+path)
  }
}
collect()
for (const f of ['LICENSE','NOTICE','THIRD-PARTY.txt','PRIVACY.md','使用说明.txt']) {
  assert.deepEqual(read(f),fs.readFileSync(f))
}
if (fs.existsSync('src/modules/vocabulary/module.ts')) {
  assert.deepEqual(read('vocabulary-NOTICE.txt'),fs.readFileSync('src/modules/vocabulary/NOTICE.txt'))
  assert.equal(Object.keys(entries).filter(k=>k.endsWith('.bin')).length,128)
}
const bytes = zipSync(entries,{level:6,mtime:new Date(2020,0,1)})
const checked = unzipSync(bytes)
assert.deepEqual(Object.keys(checked).sort(),Object.keys(entries).sort())
for (const name in entries) assert.deepEqual(checked[name],entries[name])
const out = 'dist/YSYX-Margin-'+manifest.version+'-extension.zip'
fs.writeFileSync(out,bytes)
console.log('Verified '+Object.keys(entries).length+' files in '+out)
