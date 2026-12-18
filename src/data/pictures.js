export const imageTypes = 'image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp'
export const imageUrl = /^data:image\/(png|jpeg|webp|avif|gif|bmp);base64,/i
export async function imageFile(file) {
  if (file.size > 12 * 1024 * 1024) throw Error('每张图片最多 12 MB')
  if (!file.size || !imageTypes.split(',').includes(file.type.toLowerCase()))
    throw Error('请选择 PNG、JPG 或 WebP 等图片')
  const data = await new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(file)
  })
  if (!imageUrl.test(data)) throw Error('图片格式不支持')
  return data
}
