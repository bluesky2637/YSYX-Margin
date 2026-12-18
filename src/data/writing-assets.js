import { imageUrl } from './pictures.js'
import { pictureNodes } from './writing.js'
// A local key survives undo. Restored backups may have different asset IDs.
export function writingAssets(record, load) {
  const files = new Map()
  pictureNodes(record.payload.doc).forEach((n, i) =>
    files.set(n.attrs.src, { ref: record.assetIds[i] }),
  )
  function read(f) {
    if (!f) throw Error('找不到这张图片')
    return (
      f.data ||
      (f.loading ??= load(f.ref).then((data) => {
        if (!imageUrl.test(data)) throw Error('无法读取这张图片')
        f.data = data
        return data
      }))
    )
  }
  return {
    get: (key) => read(files.get(key)),
    register(data) {
      const src = 'local:' + crypto.randomUUID()
      files.set(src, { data })
      return src
    },
    async batch(doc, base) {
      const list = pictureNodes(doc).map((n) => files.get(n.attrs.src))
      if (list.length === base.assetIds.length && list.every((f, i) => f?.ref === base.assetIds[i]))
        return
      const items = await Promise.all(
        list.map(async (f) =>
          f?.ref && base.assetIds.includes(f.ref) ? { ref: f.ref } : { data: await read(f) },
        ),
      )
      return { asset: { items }, committed: (ids) => list.forEach((f, i) => (f.ref = ids[i])) }
    },
  }
}
