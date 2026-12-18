// A single toolbar listener. A paired lookup can consume its own tab before the general reader.
const clicks = [],
  commands = new Map()
export function onAction(priority, run) {
  if (!clicks.length)
    chrome.action?.onClicked.addListener(async (tab) => {
      for (const action of clicks) if (await action.run(tab)) return
    })
  clicks.push({ priority, run })
  clicks.sort((a, b) => b.priority - a.priority)
}
export function onCommand(id, run) {
  if (commands.has(id)) throw Error('重复后台命令')
  commands.set(id, run)
}
export function command(op) {
  return commands.get(op)
}
