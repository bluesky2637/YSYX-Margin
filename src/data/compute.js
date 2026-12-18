// Build-time constant containing exclusively the packaged worker bundle.
// Only data goes through postMessage. No extension files are exposed to pages.
export async function compute(op, payload, fallback) {
  let worker, url
  try {
    url = URL.createObjectURL(new Blob([__COMPUTE_SOURCE__], { type: 'text/javascript' }))
    worker = new Worker(url, { name: 'YSYX-' + op })
    const result = await new Promise((ok, reject) => {
      worker.onmessage = (e) => ok(e.data)
      worker.onerror = (e) => {
        e.preventDefault()
        ok(null)
      }
      worker.onmessageerror = () => reject(Error('无法读取后台任务结果'))
      worker.postMessage({ op, payload })
    })
    if (result?.error) throw Error(result.error)
    if (result) return result.value
  } catch (err) {
    if (worker) throw err
  } finally {
    worker?.terminate()
    if (url) URL.revokeObjectURL(url)
  }
  // Some site policies disable blob workers. Keep local recovery available.
  console.warn('YSYX 后台线程不可用，本次导出或导入将使用兼容模式')
  return fallback(payload)
}
