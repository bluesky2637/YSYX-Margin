import type { Entry } from '../contracts'

// Match records to live regions by id and anchor. A new page may reuse the
// record id but replace the underlying paragraph, so identity alone won't do.
export interface RegionView {
  attached: (block: HTMLElement) => boolean
  sync: (record: Entry, children: Map<string, Entry>) => void
  dispose: () => void
}
export function regionCollection<T extends RegionView>(
  owns: (record: Entry) => boolean,
  resolve: (record: Entry) => HTMLElement | null,
  mount: (record: Entry, block: HTMLElement) => T,
) {
  const live = new Map<string, T>()
  function drop(id: string) {
    live.get(id)?.dispose()
    live.delete(id)
  }
  function sync(records: Entry[]) {
    const groups = new Map<string, Map<string, Entry>>()
    const keep = new Set<string>()
    for (const child of records) {
      const parent = child.layout.layer?.id
      if (!parent) continue
      if (!groups.has(parent)) groups.set(parent, new Map())
      groups.get(parent).set(child.id, child)
    }
    for (const record of records) {
      if (!owns(record)) continue
      const block = resolve(record)
      if (!block) continue
      const { id } = record
      if (live.has(id) && !live.get(id).attached(block)) drop(id)
      if (!live.has(id)) live.set(id, mount(record, block))
      live.get(id).sync(record, groups.get(id) ?? new Map())
      keep.add(id)
    }
    for (const id of live.keys()) if (!keep.has(id)) drop(id)
  }
  return {
    owns,
    sync,
    get: (id: string) => live.get(id),
    has: (id: string) => live.has(id),
    values: () => live.values(),
    dispose: () => {
      for (const id of live.keys()) drop(id)
    },
  }
}
