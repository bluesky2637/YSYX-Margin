// This is a packaged dedicated worker, started only for a portable backup.
// The directory handle is structured-cloned. Raw images never cross the UI.
import { zipSync } from 'fflate'
import { directory, inspect, restore } from './format.js'
self.onmessage = async ({ data: handle }) => {
  try {
    const root = await directory(handle)
    const index = await inspect(root)
    const { files } = await restore(root, index, true)
    const entries = Object.create(null)
    for (const [path, bytes] of Object.entries(files))
      entries['YSYX-Notes/' + path] = [bytes, { level: path.startsWith('assets/') ? 0 : 4 }]
    const bytes = zipSync(entries)
    self.postMessage({ bytes }, [bytes.buffer])
  } catch (e) {
    self.postMessage({ error: e.message || '备份压缩失败' })
  }
}
