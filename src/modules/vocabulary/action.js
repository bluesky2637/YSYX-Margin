import { onCommand } from '../../background/actions.js'
import { dictionary } from './dictionary.js'

const lookup = dictionary((file) => fetch(chrome.runtime.getURL('ecdict/' + file)))
onCommand('vocabulary.lookup', (request) => lookup(request.word))
