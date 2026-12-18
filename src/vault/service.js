import { check, id, REC, uid, equal } from '../data/model.js'
import { repository, openVault, readSettings } from './database.js'
import { prefKey, STATUS } from './keys.js'
import { backup, createIndex, inspect, restore, directory, folderName } from './format.js'

const alarm = 'ysyx.directory.retry'
export const access = { mode: 'readwrite' }
const reason = (e) =>
  ({
    NotAllowedError: '目录授权已失效，请重新授权',
    NotFoundError: '找不到备份目录或文件，请检查磁盘及目录位置',
    QuotaExceededError: '存储空间不足，请腾出空间后重试',
    NoModificationAllowedError: '目录不可写或文件已被占用',
  })[e.name] ||
  e.message ||
  '备份失败，请检查目录'

export function vaultService(api) {
  const local = api.storage.local,
    db = openVault(),
    { meta, pending, rows } = db
  const repo = repository(db, local, schedule)
  let timer,
    serial = Promise.resolve()
  function exclusive(fn) {
    const job = serial.then(fn)
    serial = job.catch(() => {})
    return job
  }
  // Only a completed first snapshot enables recording. A 7.3.0 binding
  // already has a savedAt timestamp, but has no verified flag.
  async function accessState() {
    const [binding, failure] = await meta.bulkGet(['binding', 'failure'])
    let error = failure || ''
    if (binding) {
      try {
        if ((await binding.handle.queryPermission(access)) !== 'granted')
          error = '目录授权已失效，请重新授权'
      } catch (e) {
        error = reason(e)
      }
    }
    return { binding, error, locked: !binding?.savedAt || binding.verified === false || !!error }
  }
  async function requireDirectory() {
    const state = await accessState()
    if (!state.locked) return
    await status()
    throw Error(state.error || '请先选择笔记目录并完成备份校验')
  }
  async function status() {
    const { binding, error, locked } = await accessState()
    const info = {
      name: binding?.name || '',
      savedAt: binding?.savedAt || 0,
      bytes: (await meta.get('size')) || 0,
      count: await rows.where('key').startsWith(REC).count(),
      pending: await pending.count(),
      error,
      locked,
    }
    if (!equal((await local.get([STATUS]))[STATUS], info)) await local.set({ [STATUS]: info })
    return info
  }
  function schedule() {
    if (timer) return
    timer = setTimeout(() => {
      timer = null
      exclusive(() => run(false)).catch(() => {})
    }, 1800)
  }
  async function ensureAlarm() {
    if (api.alarms && !(await api.alarms.get(alarm)))
      await api.alarms.create(alarm, { periodInMinutes: 1 })
  }
  async function run(full) {
    const binding = await meta.get('binding')
    if (!binding) {
      if (full) throw Error('请先选择本地目录')
      return
    }
    try {
      await ensureAlarm()
      const { handle } = binding
      check((await handle.queryPermission(access)) === 'granted', '目录授权已失效，请重新授权')
      const batch = await pending.toArray()
      const settings = await readSettings(local)
      if (
        !full &&
        binding.verified !== false &&
        !batch.length &&
        equal(settings, binding.settings) &&
        !(await meta.get('failure'))
      )
        return
      const root = await directory(handle)
      const prior = await inspect(root)
      check(prior?.vault === binding.vault, '目录已移动或索引不匹配，请确认后重新连接')
      check(
        prior.commit === binding.commit || prior.commit === binding.next,
        '目录已被其他设备修改，请断开后重新选择，避免覆盖',
      )
      if (full) {
        const changed = new Set(batch.map((b) => b.id))
        for (const key of await rows.where('key').startsWith(REC).primaryKeys()) {
          const k = key.slice(REC.length)
          if (!changed.has(k)) batch.push({ id: k })
        }
      }
      // A suspended worker may restart after index.json closes but before
      // the completed token is acknowledged in IndexedDB.
      const next = uid()
      await meta.put({ ...binding, commit: prior.commit, next }, 'binding')
      const result = await backup(root, prior, batch, settings, repo.get, full, next)
      await db.transaction('rw', meta, pending, async () => {
        const still = await pending.bulkGet(batch.map((b) => b.id))
        await pending.bulkDelete(
          still.filter((v, i) => v && v.token === batch[i].token).map((v) => v.id),
        )
        await meta.put(
          {
            ...binding,
            verified: true,
            commit: result.commit,
            next: null,
            savedAt: result.savedAt,
            settings,
          },
          'binding',
        )
        await meta.delete('failure')
      })
      if (await pending.count()) schedule()
      return status()
    } catch (e) {
      const message = reason(e)
      await meta.put(message, 'failure')
      await status()
      throw Error(message)
    }
  }
  async function connect(m) {
    check(id(m.token))
    const key = 'candidate:' + m.token
    const handle = await meta.get(key)
    await meta.delete(key)
    check(handle && (await handle.queryPermission(access)) === 'granted', '请重新选择并允许读写')
    const root = await directory(handle, true)
    let index = await inspect(root)
    check((index?.commit || '') === m.commit, '所选目录有变化，请重新选择')
    const pack = index ? await restore(root, index) : null
    if (!index) index = await createIndex(root)
    const name = handle.name === folderName ? folderName : handle.name + ' / ' + folderName
    const binding = {
      handle,
      verified: false,
      name,
      vault: index.vault,
      commit: index.commit,
      savedAt: index.savedAt,
      settings: index.settings,
    }
    const added = await repo.attach(binding, pack)
    await ensureAlarm()
    await run(true)
    return { added }
  }
  async function admin(m) {
    return exclusive(async () => {
      switch (m.op) {
        case 'vault.connect':
          return connect(m)
        case 'vault.detach':
          await meta.bulkDelete(['binding', 'failure'])
          await api.alarms?.clear(alarm)
          return status()
        case 'vault.backup':
          return run(true)
        case 'vault.status':
          return status()
        default:
          throw Error('未知目录操作')
      }
    })
  }
  api.storage.onChanged.addListener((delta, area) => {
    if (area === 'local' && Object.keys(delta).some(prefKey)) schedule()
  })
  async function resume() {
    await repo.start()
    if (await meta.get('binding')) {
      await ensureAlarm()
      schedule()
    }
  }
  return { repo, ready: repo.initialized, admin, resume, alarm, status, requireDirectory }
}
