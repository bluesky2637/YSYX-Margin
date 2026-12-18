import { check, validate, validAsset } from './model.js'
export function encodeNotes(data) {
  return new Blob([JSON.stringify(data)], { type: 'application/json' })
}
export async function decodeNotes(file) {
  const data = JSON.parse(await file.text())
  check(data?.version === 7 && Array.isArray(data.records) && data.assets, '请选择 7.x 备份')
  const ids = new Set()
  for (const n of data.records) {
    validate(n)
    check(!ids.has(n.id), '备份存在重复编号')
    ids.add(n.id)
    for (const k of n.assetIds) {
      check(Object.hasOwn(data.assets, k), '缺少附件')
      validAsset(data.assets[k])
    }
  }
  return data
}
