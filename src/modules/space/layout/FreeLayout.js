import { baseBoxes, plan } from './Geometry.js'

export const FreeLayout = {
  arrange: (items) => plan(baseBoxes(items)),
}
