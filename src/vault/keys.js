import { PREF } from '../data/model.js'
export const STATUS = 'vault:status'
export const prefKey = (k) =>
  k === PREF ||
  k === 'margin7:recall-enabled' ||
  /^margin7:(display|workspace|window):[\w:-]+$/.test(k)
