export interface BlockPoint {
  head: string
  hash: string
  q: string
  prev: string
  next: string
  title: string
}
export type Anchor =
  | { type: 'page'; head: ''; q: ''; title: '' }
  | (BlockPoint & { type: 'block' })
  | (BlockPoint & {
      type: 'range'
      end: BlockPoint
      offset: number
      exact: string
      prefix: string
      suffix: string
    })
export interface Layout {
  viewportHeight?: number | null
  side: 'left' | 'right'
  width: number
  dx: number
  dy: number
  manual: boolean
  line?: boolean
  plain?: boolean
  collapsed?: boolean
  arrangement?: string | null
  grid?: string | null
  pairs?: Array<{ members: Array<{ id: string; token: string | null }>; y: number; inset?: number }>
  layer?: {
    id: string | null
    x: number
    y: number
    span: number
    order?: number
    token?: string
    side?: number | null
    fit?: boolean
    placed?: boolean
    widthMode?: string
    rest?: number
    inset?: number
  } | null
  compact?: { x: number; dy: number; width: number } | null
}
export interface Entry<P = any> {
  id: string
  kind: string
  page: string
  schemaVersion: number
  anchor: Anchor
  layout: Layout
  payload: P
  assetIds: string[]
  extensions: Record<string, any>
  summary: string
  revision: number
  createdAt?: number
  updatedAt: number
  contentAt?: number
  deletedAt: number
  conflict?: boolean
}
export type Point = {
  x: number
  y: number
  block?: HTMLElement
  resolve?: () => Promise<Point>
  free?: boolean
  independent?: boolean
  relatedTo?: string
  region?: string
  auto?: boolean
  autoStart?: number
  workspaceSide?: 'left' | 'right'
  overlay?: boolean
  scalable?: boolean
}
export type SaveCard = (payload: Record<string, unknown>, asset?: string) => Promise<Entry>
export type PasteRule<T> = { priority: number } & (
  | { type: 'text'; read: (text: string, html?: string) => T | null }
  | { type: 'files'; read: (files: File[]) => T | null }
)
export interface Card<T = never> {
  width: number
  minWidth?: number
  stretchInMargin?: boolean
  previewOnExpand?: boolean
  lockRatio?: boolean
  /** A selector inside the rendered card. */
  heightControl?: { selector: string; min?: number }
  parked?: (n: Entry) => boolean
  foldTitle?: (n: Entry) => string
  keepEmpty?: boolean
  ownEdit?: boolean
  quickLabel?: string
  keywords?: string
  order?: number
  double?: boolean
  paste?: PasteRule<T>
  create?: (save: SaveCard, content?: T) => void | Promise<void>
  render?: (body: HTMLElement, n: Entry, actions: any) => void
  mount?: (body: HTMLElement, n: Entry) => { sync: (n: Entry) => void; dispose: () => void }
  edit?: (n: Entry) => void
  settings?: (panel: HTMLElement, n: Entry) => void
}
export interface JournalEntry {
  pictures?: Array<{ at?: number; name: string }>
  text?: string
  title?: string
  format?: 'text' | 'code' | 'image' | 'drawing' | 'highlight'
  language?: string
  appearance?: Record<string, string>
  shade?: number
  context?: string
}
export type ArticleBounds = {
  l: number
  right: number
  min: number
  leftSpace: number
  rightSpace: number
  w: number
}
export interface RegionItem {
  id: string
  x: number
  y: number
  width: number
  height: number
  auto: boolean
  placed?: boolean
  side?: number | null
  rest?: number
  inset?: number
  collapsed: boolean
}
export interface RegionService {
  write: (id: string, enable?: boolean) => Promise<void>
  reserveCanvas?: (id: string) => (() => void) | undefined
  sync: (records: Entry[]) => void
  owns: (record: Entry) => boolean
  begin: () => void
  arrange: (id: string, items: RegionItem[]) => Map<string, { x: number; y: number }>
  prepare: (
    where: { layout: Layout; anchor: Anchor },
    kind: string,
  ) => { layout: Layout; anchor: Anchor }
  paired: (id: string, card: string) => boolean
  width: (id: string, span: number, preferred: number, n: Entry) => number
  fixed: (id: string) => boolean
  reference: (layer: Layout['layer'], height: number) => Layout['layer']
  project: (id: string, y: number) => { y: number; inset?: number }
  end: () => void
  rect: (id: string) => { left: number; top: number; bottom: number; width: number } | undefined
  hit: (x: number, y: number) => string | undefined
  jump: (id: string, read?: boolean) => boolean
  has: (id: string) => boolean
  record: (id: string) => Entry | undefined
  settings: (parent: HTMLElement, n: Entry) => void
}
export type Choice = { label: string; run: () => void }
export type SelectionAction = {
  label: string
  title: string
  order?: number
  matches: (text: string) => boolean
  hit?: (event: MouseEvent) => boolean
  choice?: (event: MouseEvent) => Choice | null
} & (
  | {
      invoke: (anchor: Extract<Anchor, { type: 'range' }>, existing?: Entry) => void
      run?: never
      markRole?: never
    }
  | { run: (mark: Entry) => void; markRole?: string; invoke?: never }
)
export interface Writer {
  sync: (n: Entry | null) => void
  dirty: () => boolean
  flush: () => Promise<boolean>
  focus: (position?: 'end' | 'start') => void
  resume?: () => (() => void) | undefined
  tools: (parent: HTMLElement) => void
  dispose: () => void
}
export interface Capabilities {
  writing: {
    margin: NonNullable<Card['mount']>
    focus: (id: string, position?: 'end' | 'start') => void
    richPaste: (text: string, html: string) => boolean
    richSeed: (text: string, html: string) => Record<string, unknown>
    pasteFences: (text: string) => string | null
    seed: (text?: string, language?: string, plain?: boolean) => Record<string, unknown>
    preview: (target: HTMLElement, record: Entry) => boolean
    draft: (
      panel: HTMLElement,
      options: any,
    ) => {
      focus: (position?: string) => void
      text: () => string
      appendText: (text: string) => boolean
      save: (asNew?: boolean) => Promise<void>
      busy: () => boolean
      remove: (action: (n: Entry) => Promise<boolean>) => Promise<void>
      reset: (value?: Entry) => void
      changed: () => boolean
    }
    line: (
      target: HTMLElement,
      value: string,
      options: any,
    ) => { text: () => string; focus: () => void }
    flush: () => Promise<boolean>
    dirty: () => boolean
    mount: (host: { sheet: HTMLElement; tail: HTMLElement }) => Writer
  }
  regions: RegionService
  marginPen: () => Promise<void>
  workspace: {
    layout: (root: HTMLElement, hidden: boolean) => void
    hide: () => void
    reveal: (side: Layout['side']) => void | Promise<void>
    headerBottom: () => number | undefined
    bounds: () => ArticleBounds | null
    sideAt: (bounds: ArticleBounds, x: number) => Layout['side'] | undefined
    target: (side?: Layout['side']) => Layout['side']
  }
  centralPen: (id: string) => void | Promise<void>
  'syntax.tokens': {
    detect: (text: string) => string
    tokens: (text: string, lang: string) => unknown[]
  }
  'editor.completion': (editor: any, dismiss: () => void) => Record<string, unknown>
  'speech.english': (word: string, lang?: string) => void
  'dictionary.import': (
    panel: HTMLElement,
    word: string,
    field: ReturnType<Capabilities['writing']['draft']>,
    onImport?: (details: { phonetic: string; lemma: string }) => void,
  ) => void
  'dictionary.lookup': (node: HTMLElement, n: Entry) => void
  'selection.hit': (event: MouseEvent) => Entry | null
  'selection.occupied': (event: MouseEvent) => boolean
  'sketch.hit': (event: MouseEvent) => boolean
  'vocabulary.edit': (record: Entry, range?: Range) => void
  'review.panel': (area: HTMLElement, reference: Range | HTMLElement | null) => void
  'review.direct': (event: MouseEvent) => boolean
  'review.local': (items: [number | null, string, number][], fallback: boolean) => void
  'review.choice': (event: MouseEvent) => Choice | null
  [style: `mark.${string}`]: () => Record<string, string>
  clearSelection: () => void
  flashRange: (range: Range) => void
  selectionTarget: () => Point | null
  filters: string[]
  filterValue: (n: Entry) => number
  badge: (n: Entry) => { name: string; color: string } | null
  badgeSettings: (node: HTMLElement, n: Entry) => void
  relations: {
    useSelection: () => boolean
    open: (n: Entry, quick?: boolean, kind?: string) => void
    actions: (
      parent: HTMLElement,
      resolve: () => Promise<Entry>,
      source?: Entry,
      menu?: boolean,
    ) => number
    prepare: (records: Entry[]) => void
    decorate: (r: { body: HTMLElement; box: HTMLElement; n: Entry }, n: Entry) => void
    point: () => Point | null
  }
}
export interface ModuleContext {
  openDisplay: () => void
  setDisplay: (options: Record<string, string>) => Promise<void>
  display: (group?: string) => Record<string, string>
  scope: {
    on: (target: EventTarget, event: string, fn: Function, capture?: boolean) => void
    add: (dispose: () => void) => void
  }
  command: (action: {
    id: string
    label: string
    pinned?: () => boolean
    group?: 'insert' | 'primary' | 'more'
    keywords?: string
    order?: number
    run: (p?: Point) => void
  }) => void
  provide: <K extends keyof Capabilities>(id: K, service: Capabilities[K]) => void
  use: <K extends keyof Capabilities>(id: K) => Capabilities[K] | undefined
  input: (
    type: 'double',
    fn: (event: MouseEvent, point: Point) => boolean,
    priority?: number,
  ) => void
  card: <T = never>(card: Card<T>) => void
  onSelection: (action: SelectionAction) => void
  selectionActions: () => SelectionAction[]
  refresh: (handler: () => void) => void
  ui: ShadowRoot
  panel: (title: string, update?: (pane: HTMLElement) => void) => HTMLElement
  close: () => void
  enabled: (id: string) => boolean
  blocks: () => HTMLElement[]
  active: () => boolean
  mode: (dispose: () => void, undo?: (back: boolean) => void, cancel?: () => void) => () => void
  busy: () => boolean
  say: (text: string) => void
  describe: (n: Entry) => string
  data: () => Entry[]
  snapshot: () => Promise<Entry[]>
  journalEntry: (n: Entry) => JournalEntry | null
  missing: () => Entry[]
  get: (id: string) => Entry
  jump: (id: string) => void
  link: (n: Entry) => void
  choose: (fn: (p: Point) => void, message?: string) => void
  block: (n: Entry) => HTMLElement | null
  point: (x: number, y: number) => Point
  relayout: () => void
  finishEdit: () => Promise<boolean>
  setFold: (id: string, collapsed: boolean) => Promise<boolean>
  articleBounds: () => ArticleBounds
  place: (p: Point, width: number) => any
  add: (payload: any, placement: any, asset?: string) => Promise<Entry>
  update: (n: Entry, fields: Partial<Entry>, asset?: string) => Promise<Entry>
  restore: (n: Entry) => Promise<Entry | undefined>
  remove: (n: Entry) => void
  trash: (n: Entry, label: string) => Promise<Entry | undefined>
  asset: (key: string) => Promise<string>
  surface: (id: string) => HTMLElement
  onDismiss: (dispose: () => void) => void
  guardPanel: (save: () => Promise<boolean>, keepOpen: () => boolean) => () => void
  anchorFor: (range: Range) => Anchor | null
  selection: () => Anchor | null
  range: (a: Anchor) => Range | null
  creators: () => Array<{ id: string; label: string; create: (p: Point) => void }>
  pointFor: (n: Entry) => Point
  labelFor: (kind: string) => string
  hidden: () => boolean
  visible: () => void
}
export interface Module {
  paperWidthLabel?: string
  styles?: string
  id: string
  label: string
  requires?: string[]
  optional?: string[]
  extraDisplay?: Record<string, NonNullable<Module['display']>>
  display?: {
    label: string
    order: number
    help: string
    common?: string[]
    helpView?: (root: HTMLElement) => void
    previewAfter?: boolean
    disabled?: (id: string, values: Record<string, string>) => boolean
    fieldsFor?: (modules: Module[]) => NonNullable<Module['display']>['fields']
    fields: Record<
      string,
      { label: string; initial: string; type?: string; choices?: Record<string, string> }
    >
    preview?: (
      root: HTMLElement,
      values: Record<string, string>,
      enabled: Map<string, unknown>,
    ) => void
  }
  description: string
  journal?: (
    n: Entry,
    prefs: (id: string) => Record<string, string>,
    descriptor?: (id: string) => Module | undefined,
  ) => JournalEntry | null
  validate?: (payload: any) => boolean
  summary?: (payload: any) => string
  activate: (ctx: ModuleContext) => void
  beforeDisable?: () => boolean
}
