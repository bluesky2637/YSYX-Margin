import { check, id, validate, validAsset, REC, HIST, FILE, PREF, uid } from '../data/model.js'
import { imageUrl } from '../data/pictures.js'
import { drawing } from '../data/strokes.js'
import { prefKey } from './keys.js'

const encode = (s) => new TextEncoder().encode(s)
const decode = (data) => new TextDecoder('utf-8', { fatal: true }).decode(data)
const json = (value) => encode(JSON.stringify(value, null, 2))
const digest = async (data) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
const hash = (s) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s)
const validId = (k) => id(k) && !['__proto__', 'constructor', 'prototype'].includes(k)
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v)
export const folderName = 'YSYX-Notes'
const recordPath = (k, item) => 'records/n-' + k + '-' + item.slot + '.json'
const notePath = (k) => 'notes/n-' + k + '.md'
const filePath = (item) => 'assets/' + item.hash + '.' + item.ext
const signature = 'YSYX-Margin/1'
let serialize
export function setSerializer(fn) {
  serialize = fn
}

export async function directory(parent, create = false) {
  if (parent.name === folderName) return parent
  try {
    return await parent.getDirectoryHandle(folderName, { create })
  } catch (e) {
    if (!create && e.name === 'NotFoundError') return null
    throw e
  }
}
async function handle(root, path, create = false) {
  const parts = path.split('/')
  if (parts.length === 2) root = await root.getDirectoryHandle(parts.shift(), { create })
  return root.getFileHandle(parts[0], { create })
}
async function read(root, path) {
  return new Uint8Array(await (await (await handle(root, path)).getFile()).arrayBuffer())
}
async function write(root, path, data) {
  const stream = await (await handle(root, path, true)).createWritable()
  try {
    await stream.write(data)
    await stream.close()
  } catch (e) {
    try {
      await stream.abort()
    } catch {}
    throw e
  }
}
async function checked(root, path, expected) {
  const data = await read(root, path)
  check((await digest(data)) === expected, '文件校验失败 · ' + path)
  return data
}
// Keep identical media intact, even on a full check. Verify new bytes before
// publishing a manifest so a failed write cannot invalidate the previous JSON.
async function persist(root, path, data, expected, existing = false) {
  if (existing) {
    try {
      if ((await digest(await read(root, path))) === expected) return
    } catch (e) {
      if (e.name !== 'NotFoundError') throw e
    }
  }
  await write(root, path, data)
  await checked(root, path, expected)
}
export async function inspect(root) {
  if (!root) return null
  let data
  try {
    data = await read(root, 'index.json')
  } catch (e) {
    if (e.name !== 'NotFoundError') throw e
    for await (const key of root.keys())
      throw Error('此目录已有文件，但找不到 index.json。请确认目录或换一个空目录。')
    return null
  }
  const { index, checksum } = JSON.parse(decode(data))
  check(
    index?.format === signature && hash(checksum) && (await digest(json(index))) === checksum,
    '备份索引不完整或校验失败，请检查目录',
  )
  check(
    validId(index.vault) &&
      validId(index.commit) &&
      Number.isSafeInteger(index.savedAt) &&
      obj(index.records) &&
      obj(index.assets) &&
      obj(index.settings),
    '备份目录格式不正确',
  )
  for (const [k, item] of Object.entries(index.records))
    check(
      validId(k) && [0, 1].includes(item.slot) && hash(item.hash) && hash(item.md),
      '笔记条目无效',
    )
  for (const [k, item] of Object.entries(index.assets))
    check(
      validId(k) &&
        hash(item.hash) &&
        ['jpeg', 'png', 'webp', 'bmp', 'gif', 'avif', 'json', 'txt'].includes(item.ext),
      '附件条目无效',
    )
  for (const [k, v] of Object.entries(index.settings))
    check(prefKey(k) && (k !== PREF || (Array.isArray(v) && v.every(id))), '备份偏好无效')
  return index
}
async function commit(root, index) {
  const checksum = await digest(json(index))
  await write(root, 'index.json', json({ index, checksum }))
  check((await inspect(root))?.commit === index.commit, '索引写入后校验失败')
}
export async function createIndex(root) {
  const index = {
    format: signature,
    vault: uid(),
    commit: uid(),
    savedAt: 0,
    records: {},
    assets: {},
    settings: {},
  }
  await commit(root, index)
  return index
}
function assetBytes(raw, ink) {
  validAsset(raw)
  const match = raw.match(imageUrl)
  if (match) {
    const bin = atob(raw.slice(match[0].length))
    return { data: Uint8Array.from(bin, (c) => c.charCodeAt(0)), ext: match[1].toLowerCase() }
  }
  return { data: encode(raw), ext: ink ? 'json' : 'txt' }
}
function asStored(bytes, ext) {
  if (ext === 'json' || ext === 'txt') return validAsset(decode(bytes))
  let bin = ''
  for (let i = 0; i < bytes.length; i += 32768)
    bin += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return validAsset('data:image/' + ext + ';base64,' + btoa(bin))
}
function markdown(n, assets) {
  const title = String(n.payload.title || n.payload.word || n.summary || n.kind).replace(
    /[\r\n]+/g,
    ' ',
  )
  const links = n.assetIds.map((k) => {
    const a = assets[k]
    return { path: '../' + (a.ext === 'json' ? 'assets/' + a.hash + '.svg' : filePath(a)) }
  })
  let body = n.payload.text || ''
  if (n.payload.doc && serialize) body = serialize(n.payload.doc, links).md
  else if (links.length) body += '\n' + links.map((f) => '![附件](' + f.path + ')').join('\n')
  const excerpt = n.anchor.exact || n.anchor.q || ''
  return encode(
    [
      '# ' + title,
      (n.deletedAt ? '回收站 · ' : '') + '[讲义原文](https://ysyx.oscc.cc' + n.page + ')',
      excerpt ? '> ' + excerpt.replace(/\n/g, '\n> ') : '',
      body,
    ]
      .filter(Boolean)
      .join('\n\n') + '\n',
  )
}

// Alternate recovery JSON slots. Markdown and README are derived previews.
export async function backup(root, prior, batch, settings, readRows, full = false, next) {
  const index = structuredClone(prior)
  const seen = new Set()
  for (const { id: k } of batch) {
    check(validId(k), '笔记编号无效')
    const pair = await readRows([REC + k, HIST + k])
    const note = validate(pair[REC + k]),
      history = pair[HIST + k] || []
    const refs = new Set()
    check(Array.isArray(history) && history.length <= 10)
    for (const n of [note, ...history]) {
      check(validate(n).id === k)
      for (const key of n.assetIds) refs.add(key)
    }
    for (const key of refs) {
      check(validId(key))
      if ((!full && Object.hasOwn(index.assets, key)) || seen.has(key)) continue
      const raw = (await readRows([FILE + key]))[FILE + key]
      const { data, ext } = assetBytes(raw, note.kind === 'ink')
      const item = { hash: await digest(data), ext }
      index.assets[key] = item
      if (full || !Object.hasOwn(prior.assets, key)) {
        await persist(root, filePath(item), data, item.hash, true)
        if (ext === 'json') {
          const svg = encode(drawing(raw))
          await persist(root, 'assets/' + item.hash + '.svg', svg, await digest(svg), true)
        }
      }
      seen.add(key)
    }
    const data = json({ note, history }),
      md = markdown(note, index.assets)
    const old = prior.records[k]
    const item = {
      hash: await digest(data),
      md: await digest(md),
      slot: old?.slot === 0 ? 1 : 0,
      refs: [...refs],
      title: note.summary,
      deleted: !!note.deletedAt,
    }
    await persist(root, notePath(k), md, item.md, item.md === old?.md)
    if (item.hash === old?.hash) {
      try {
        await checked(root, recordPath(k, old), old.hash)
        item.slot = old.slot
      } catch (e) {
        if (e.name !== 'NotFoundError' && !e.message?.startsWith('文件校验失败')) throw e
      }
    }
    if (item.slot !== old?.slot) await persist(root, recordPath(k, item), data, item.hash)
    index.records[k] = item
  }
  const referenced = new Set(Object.values(index.records).flatMap((entry) => entry.refs))
  for (const key of Object.keys(index.assets)) if (!referenced.has(key)) delete index.assets[key]
  index.settings = settings
  index.savedAt = Date.now()
  index.commit = next
  const catalogue = [
    '# 讲义笔记',
    '',
    ...Object.entries(index.records).map(
      ([k, item]) =>
        '- ' +
        (item.deleted ? '（回收站）' : '') +
        '[' +
        String(item.title || k).replace(/[\[\]\r\n]/g, ' ') +
        '](' +
        notePath(k) +
        ')',
    ),
  ]
  const readme = encode(catalogue.join('\n') + '\n')
  await persist(root, 'README.md', readme, await digest(readme), true)
  check((await inspect(root))?.commit === prior.commit, '目录被其他窗口修改，请重新连接')
  await commit(root, index)
  return index
}

export async function restore(root, index, includeFiles = false) {
  const values = Object.create(null),
    files = Object.create(null),
    refs = new Set()
  for (const [k, item] of Object.entries(index.records)) {
    const path = recordPath(k, item)
    const data = await checked(root, path, item.hash)
    const { note, history } = JSON.parse(decode(data))
    check(
      validate(note).id === k && Array.isArray(history) && history.length <= 10,
      '笔记编号或历史无效',
    )
    for (const n of [note, ...history]) {
      check(validate(n).id === k)
      for (const key of n.assetIds) refs.add(key)
    }
    values[REC + k] = note
    if (history.length) values[HIST + k] = history
    if (includeFiles) {
      files[path] = data
      files[notePath(k)] = await checked(root, notePath(k), item.md)
    }
  }
  for (const key of refs) {
    check(Object.hasOwn(index.assets, key), '缺少附件索引')
    const a = index.assets[key],
      path = filePath(a)
    const data = await checked(root, path, a.hash)
    values[FILE + key] = asStored(data, a.ext)
    if (includeFiles) {
      files[path] = data
      if (a.ext === 'json') files['assets/' + a.hash + '.svg'] = encode(drawing(values[FILE + key]))
    }
  }
  check((await inspect(root))?.commit === index.commit, '读取期间目录已更改，请重试')
  if (includeFiles) {
    files['index.json'] = await read(root, 'index.json')
    files['README.md'] = await read(root, 'README.md')
  }
  return { values, settings: index.settings, files }
}
