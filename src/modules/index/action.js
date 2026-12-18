// One local index in the MV3 extension worker, shared by all lecture tabs.
// The storage mirror contains the committed versions, never live editor drafts.
import { onCommand } from '../../background/actions.js'
import { REC } from '../../data/model.js'
import { searchIndex } from './search.js'

const index = searchIndex(chrome.storage.local)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return
  for (const [key, change] of Object.entries(changes)) {
    if (!key.startsWith(REC)) continue
    const row = change.newValue
    index.update(key.slice(REC.length), row)
  }
})
onCommand('index.query', async ({ query }) => index.search(query))
