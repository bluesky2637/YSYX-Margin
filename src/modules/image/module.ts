import styles from './style.css'
import type { Module } from '../../contracts'
import { el } from '../../surfaces/dom.js'
import { imageTypes, imageUrl as safe, imageFile } from '../../data/pictures.js'
export default {
  styles,
  id: 'image',
  paperWidthLabel: '图片卡',
  journal: (n) => ({ format: 'image', title: n.payload.name }),
  label: '图片',
  description: '粘贴截图、从文件选图、放大与等比缩放',
  summary: (p) => p.name || '图片',
  validate: (p) => typeof p.name === 'string',
  activate(c) {
    c.scope.on(document, 'keydown', (event) => {
      if (event.key === 'Escape') c.ui.querySelector('.zoom')?.remove()
    })
    const file = el('input', c.ui)
    file.hidden = true
    file.type = 'file'
    file.multiple = true
    file.accept = imageTypes
    c.scope.add(() => {
      file.remove()
      c.ui.querySelector('.zoom')?.remove()
    })
    let pending
    async function insert(files: File[], save) {
      for (const f of files) {
        let data
        try {
          data = await imageFile(f)
        } catch (e) {
          c.say(e.message)
          continue
        }
        await save({ name: f.name || '截图' }, data)
      }
    }
    file.onchange = () => {
      const save = pending
      pending = null
      if (save) insert([...file.files], save).catch((e) => c.say(e.message))
      file.value = ''
    }
    file.oncancel = () => {
      pending = null
    }
    c.card({
      width: 298,
      order: 20,
      quickLabel: '图片',
      paste: {
        type: 'files',
        priority: 100,
        read(files) {
          const images = files.filter((f) => f.type.startsWith('image/'))
          return images.length ? images : null
        },
      },
      create(save, files) {
        if (files) return insert(files, save)
        pending = save
        file.click()
      },
      lockRatio: true,
      render(body, n, a) {
        const img = el('img', body)
        img.draggable = false
        img.alt = n.summary
        img.onpointerdown = a.drag
        c.asset(n.assetIds[0])
          .then((data) => {
            if (safe.test(data)) img.src = data
            else img.alt = '找不到图片'
          })
          .catch(a.fail)
        img.ondblclick = () => {
          const d = el('div', c.ui, 'zoom')
          el('img', d).src = img.src
          d.onclick = () => d.remove()
        }
      },
    })
  },
} satisfies Module
