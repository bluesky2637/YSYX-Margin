// One generation per lecture block. The site observer invalidates a block
// even when a framework replaces a text node with identical characters.
const blocks = new WeakMap()
export function forgetBlock(element) {
  blocks.delete(element)
}
export function blockSnapshot(element) {
  return blocks.get(element)
}
export function blockText(element) {
  let entry = blocks.get(element)
  if (!entry) {
    entry = { text: element.textContent }
    blocks.set(element, entry)
  }
  return entry.text
}
