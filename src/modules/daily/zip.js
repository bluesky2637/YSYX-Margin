import { strToU8, zipSync } from 'fflate'

// Names and journal policy belong here. CRC, compression, UTF-8 filenames,
// binary data and ZIP headers are handled by the upstream library.
export function archive(files, date = new Date()) {
  const entries = Object.create(null)
  let size = 22
  for (const [name, raw] of files) {
    if (
      !name ||
      name.startsWith('/') ||
      name.includes('..') ||
      name.includes('\\') ||
      Object.hasOwn(entries, name)
    )
      throw Error('导出路径不合法')
    const data = typeof raw === 'string' ? strToU8(raw) : raw
    size += data.length + 76 + strToU8(name).length * 2
    if (size >= 0xffffffff) throw Error('当日导出超过 ZIP32 容量')
    entries[name] = [
      data,
      { level: /\.(png|webp|jpe?g|avif|gif)$/i.test(name) ? 0 : 4, mtime: date },
    ]
  }
  if (Object.keys(entries).length >= 65535) throw Error('当日导出超过 ZIP32 容量')
  return new Blob([zipSync(entries)], { type: 'application/zip' })
}
