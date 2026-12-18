// Run after npm ci. Verify the installed license texts against the distribution.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n','\n')
const packages = JSON.parse(read('package-lock.json')).packages
const archived = JSON.parse(read('upstream/index.json')).packages
const groups = new Map()
let count = 0
for (const [path, meta] of Object.entries(packages)) {
  if (!path || meta.dev) continue
  const name = path.split('node_modules/').at(-1)
  const pkg = JSON.parse(read(path+'/package.json'))
  assert.equal(pkg.name, name)
  assert.equal(pkg.version, meta.version)
  assert.equal(pkg.license, meta.license)
  const ref = archived[count++]
  assert.ok(ref && ref.name === name && ref.version === meta.version &&
    ref.integrity === meta.integrity && ref.license === meta.license && ref.url === meta.resolved,
    'Review upstream/index.json for '+name)
  const files = fs.readdirSync(path)
  const license = files.find(f=>/^license([.].*)?$/i.test(f))
  assert.ok(license, name+' license not found')
  const body = read(path+'/'+license).trim()
  if (!groups.has(body)) groups.set(body,[])
  groups.get(body).push(name+' '+pkg.version)
  for (const file of files.filter(f=>/^notice([.].*)?$/i.test(f))) {
    assert.ok(read('NOTICE').includes(read(path+'/'+file).trim()), name+' NOTICE is missing')
  }
}
assert.equal(count,archived.length)
const header = 'Runtime software notices. Versions and checksums are listed in upstream/index.json in the source distribution.'
const expected = [header,...Array.from(groups,([body,names])=>names.join('\n')+'\n\n'+body)].join('\n\n')+'\n'
assert.ok(read('THIRD-PARTY.txt')===expected,'Review THIRD-PARTY.txt against installed dependencies')
const dict = 'src/modules/vocabulary/'
const info = JSON.parse(read(dict+'dictionary/index.json'))
assert.ok(read(dict+'NOTICE.txt').includes(info.sha256))
console.log('Verified runtime license texts and metadata for '+count+' packages, NOTICE and ECDICT source hash reference.')
