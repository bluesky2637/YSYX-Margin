// Only observe notes. Dialog drafts have a separate, explicit lifetime.
const callbacks = new WeakMap()
let observer
export function observeWriting(element, notify) {
  if (!globalThis.IntersectionObserver) {
    notify(true)
    return () => {}
  }
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) callbacks.get(entry.target)?.(entry.isIntersecting)
    },
    { rootMargin: '540px 0px' },
  )
  callbacks.set(element, notify)
  observer.observe(element)
  return () => {
    observer.unobserve(element)
    callbacks.delete(element)
  }
}
