import { CASE_STUDIES, TYPE_ROLES, type CaseSlug, type TypeRole } from '../components/project/typeRoles'

/**
 * TypeTune: what the type panel (?tune=type) does to a case study.
 *
 * It keeps a short list of changes, each one property of one kind of text, and
 * writes them over the page as a single <style>. Nothing in the site's own CSS
 * is touched, and what a property is without a change is always read from the
 * page, never from a copy, so the panel can't drift from the stylesheets.
 *
 * Sizes are two properties, one for each layout (the pages stack at 899px),
 * because the site sets them apart. Everything else is shared by both. The
 * kinds sized by the window (`fluid`) keep scaling with it after an edit.
 *
 * Changes are kept in this browser only (localStorage).
 */

export type Font = 'fraunces' | 'geist' | 'mono'
export type Prop =
  | 'font' | 'style' | 'size' | 'sizePhone' | 'weight' | 'leading' | 'tracking' | 'opsz' | 'soft' | 'measure'
export type Value = number | Font | 'roman' | 'italic'
export type Scope = 'all' | 'page'
type Layout = 'desktop' | 'phone'

export interface Setting {
  font: Font
  style: 'roman' | 'italic'
  size: number
  weight: number
  /** Unitless. */
  leading: number
  /** em. */
  tracking: number
  opsz: number
  soft: number
  /** Fraunces' leaning letters, where the site asks for them. Kept, not offered. */
  wonk: number | null
  /** px. */
  measure: number
}

interface Change {
  v: Value
  /** What it was, on the page and at the window width it was changed at. */
  from: Value
  at: number
  on: CaseSlug
}
type RoleChanges = Partial<Record<Prop, Change>>
type Changes = Record<string, RoleChanges>

interface Store {
  all: Changes
  pages: Partial<Record<CaseSlug, Changes>>
}

export interface TuneState {
  /** The case study on screen; null anywhere else. */
  slug: CaseSlug | null
  layout: Layout
  width: number
  /** What the site sets, role by role. A role that isn't on this page is absent. */
  base: Record<string, Setting>
  counts: Record<string, number>
  store: Store
  /** Showing the page without the changes. */
  original: boolean
  canUndo: boolean
}

const KEY = 'type-tune:v1'
const PHONE = '(max-width: 899px)'
const ARTICLE = 'article[data-layout="notebook"]'
const FAMILY: Record<Font, string> = {
  fraunces: 'var(--font-display)',
  geist: 'var(--font-reading)',
  mono: 'var(--font-mono)',
}
export const FONT_NAME: Record<Font, string> = { fraunces: 'Fraunces', geist: 'Geist', mono: 'JetBrains Mono' }

const EMPTY: Store = { all: {}, pages: {} }
const round = (n: number, places: number) => Number(n.toFixed(places))

function load(): Store {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Store | null
    if (kept?.all && kept.pages) return kept
  } catch {
    /* unreadable: start clean */
  }
  return EMPTY
}

function slugFrom(path: string): CaseSlug | null {
  const slug = /^\/works\/([^/]+)\/?$/.exec(path)?.[1]
  return CASE_STUDIES.find((c) => c.slug === slug)?.slug ?? null
}

/** The value of one axis in a computed font-variation-settings. */
function axis(settings: string, tag: string): number | null {
  const found = new RegExp(`["']${tag}["']\\s+(-?[\\d.]+)`).exec(settings)
  return found ? Number(found[1]) : null
}

/** Drop what is empty, so "nothing changed" is one shape. */
function tidy(store: Store): Store {
  const clean = (changes: Changes): Changes =>
    Object.fromEntries(Object.entries(changes).filter(([, c]) => Object.keys(c).length > 0))
  const pages: Store['pages'] = {}
  for (const { slug } of CASE_STUDIES) {
    const kept = clean(store.pages[slug] ?? {})
    if (Object.keys(kept).length > 0) pages[slug] = kept
  }
  return { all: clean(store.all), pages }
}

export class TypeTune {
  private state: TuneState = {
    slug: null,
    layout: 'desktop',
    width: 0,
    base: {},
    counts: {},
    store: load(),
    original: false,
    canUndo: false,
  }
  private listeners = new Set<() => void>()
  private sheet: HTMLStyleElement | null = null
  private article: Element | null = null
  private hot: string | null = null
  private before: Store | null = null
  private wait = 0
  private flash = 0

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getState = (): TuneState => this.state

  /** Puts the stylesheet on the page and follows route changes and resizes. */
  start(): () => void {
    const sheet = document.createElement('style')
    sheet.dataset.typeTune = ''
    document.head.append(sheet)
    this.sheet = sheet

    // A case study is a new <article> each time; nothing else here needs a look.
    const watch = new MutationObserver(() => {
      if (document.querySelector(ARTICLE) !== this.article) this.look()
    })
    watch.observe(document.body, { childList: true, subtree: true })
    window.addEventListener('resize', this.later)
    this.look()

    return () => {
      watch.disconnect()
      window.removeEventListener('resize', this.later)
      window.clearTimeout(this.wait)
      window.clearTimeout(this.flash)
      sheet.remove()
      this.sheet = null
      this.article = null
    }
  }

  private later = (): void => {
    window.clearTimeout(this.wait)
    this.wait = window.setTimeout(() => this.look(), 30)
  }

  private set(next: Partial<TuneState>): void {
    this.state = { ...this.state, ...next }
    this.write()
    this.listeners.forEach((listener) => listener())
  }

  /** Reads what the site itself sets, with the changes lifted for the moment. */
  private look(): void {
    const slug = slugFrom(window.location.pathname)
    const article = slug ? document.querySelector(ARTICLE) : null
    this.article = document.querySelector(ARTICLE)
    const base: Record<string, Setting> = {}
    const counts: Record<string, number> = {}
    if (article && this.sheet) {
      this.sheet.disabled = true
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const measure = parseFloat(getComputedStyle(article).getPropertyValue('--measure-reading')) * rem
      for (const role of TYPE_ROLES) {
        const found = article.querySelectorAll(role.sel)
        counts[role.id] = found.length
        if (found.length > 0) base[role.id] = this.read(found[0], measure)
      }
      this.sheet.disabled = false
    }
    this.set({
      slug: article ? slug : null,
      layout: window.matchMedia(PHONE).matches ? 'phone' : 'desktop',
      width: window.innerWidth,
      base,
      counts,
    })
  }

  private read(el: Element, measure: number): Setting {
    const css = getComputedStyle(el)
    const size = parseFloat(css.fontSize)
    const family = css.fontFamily.toLowerCase()
    return {
      font: family.startsWith('geist') ? 'geist' : family.includes('mono') ? 'mono' : 'fraunces',
      style: css.fontStyle === 'normal' ? 'roman' : 'italic',
      size: round(size, 2),
      weight: Number(css.fontWeight),
      leading: round(parseFloat(css.lineHeight) / size || 1.2, 3),
      tracking: round(parseFloat(css.letterSpacing) / size || 0, 4),
      // Unset, the browser gives Fraunces the cut for its own size.
      opsz: axis(css.fontVariationSettings, 'opsz') ?? Math.round(Math.min(144, Math.max(9, size))),
      soft: axis(css.fontVariationSettings, 'SOFT') ?? 0,
      wonk: axis(css.fontVariationSettings, 'WONK'),
      measure: Math.round(measure),
    }
  }

  /* ---- what is set ------------------------------------------------------- */

  private changesFor(role: string, slug: CaseSlug | null = this.state.slug): RoleChanges {
    const { store } = this.state
    return { ...store.all[role], ...(slug ? store.pages[slug]?.[role] : undefined) }
  }

  get sizeProp(): 'size' | 'sizePhone' {
    return this.state.layout === 'phone' ? 'sizePhone' : 'size'
  }

  /** The size a change comes to at this window's width. */
  private sizeOf(role: TypeRole, change: Change, base: Setting): number {
    if (!role.fluid) return change.v as number
    return (change.v as number) * (base.size / (change.from as number))
  }

  /** What a role is set to on this page, changes included. */
  setting(role: TypeRole): Setting | null {
    const base = this.state.base[role.id]
    if (!base) return null
    const c = this.changesFor(role.id)
    const size = c[this.sizeProp]
    const now: Setting = { ...base }
    if (c.font) now.font = c.font.v as Font
    if (c.style) now.style = c.style.v as Setting['style']
    if (size) now.size = round(this.sizeOf(role, size, base), 1)
    if (c.weight) now.weight = c.weight.v as number
    if (c.leading) now.leading = c.leading.v as number
    if (c.tracking) now.tracking = c.tracking.v as number
    if (c.opsz) now.opsz = c.opsz.v as number
    if (c.soft) now.soft = c.soft.v as number
    if (c.measure) now.measure = c.measure.v as number
    return now
  }

  /** Whether anything is set for a role on this page, in this layout. */
  touched(role: string): boolean {
    const other = this.sizeProp === 'size' ? 'sizePhone' : 'size'
    return Object.keys(this.changesFor(role)).some((p) => p !== other)
  }

  /** The properties that differ here from what the site has. A role matched from
   * this page is set, but nothing on this page has moved. */
  changed(role: TypeRole): Set<Prop> {
    const base = this.state.base[role.id]
    const now = this.setting(role)
    if (!base || !now) return new Set()
    return new Set(
      (Object.keys(this.changesFor(role.id)) as Prop[]).filter((prop) => {
        if (prop === 'size' || prop === 'sizePhone') return prop === this.sizeProp && now.size !== round(base.size, 1)
        return now[prop] !== base[prop]
      }),
    )
  }

  count(): number {
    const { store } = this.state
    return [store.all, ...Object.values(store.pages)].reduce(
      (sum, changes) => sum + Object.values(changes).reduce((n, c) => n + Object.keys(c).length, 0),
      0,
    )
  }

  /* ---- changing it ------------------------------------------------------- */

  private keep(store: Store, canUndo = false): void {
    const tidied = tidy(store)
    try {
      localStorage.setItem(KEY, JSON.stringify(tidied))
    } catch {
      /* no storage: the changes last as long as the page */
    }
    if (!canUndo) this.before = null
    this.set({ store: tidied, canUndo, original: false })
  }

  change(role: TypeRole, prop: Prop, value: Value, scope: Scope): void {
    const { slug, base, store, width } = this.state
    const was = base[role.id]
    if (!slug || !was) return
    const from = prop === 'sizePhone' ? was.size : was[prop]
    const next: Change = { v: value, from, at: width, on: slug }
    if (scope === 'page') {
      const page = store.pages[slug] ?? {}
      this.keep({
        ...store,
        pages: { ...store.pages, [slug]: { ...page, [role.id]: { ...page[role.id], [prop]: next } } },
      })
      return
    }
    // Set for all four, it is set for all four: no page keeps its own.
    this.keep({
      all: { ...store.all, [role.id]: { ...store.all[role.id], [prop]: next } },
      pages: this.without(store.pages, role.id, prop),
    })
  }

  private without(pages: Store['pages'], role: string, prop?: Prop): Store['pages'] {
    const next: Store['pages'] = {}
    for (const { slug } of CASE_STUDIES) {
      const page = pages[slug]
      if (!page) continue
      const kept: RoleChanges = prop ? { ...page[role] } : {}
      if (prop) delete kept[prop]
      next[slug] = { ...page, [role]: kept }
    }
    return next
  }

  /** Puts one property back, or the whole role: here, and in what is set for all four. */
  reset(role: string, prop?: Prop): void {
    const { slug, store } = this.state
    const all: RoleChanges = prop ? { ...store.all[role] } : {}
    if (prop) delete all[prop]
    const page = slug ? store.pages[slug] : undefined
    const mine: RoleChanges = prop ? { ...page?.[role] } : {}
    if (prop) delete mine[prop]
    this.keep({
      all: { ...store.all, [role]: all },
      pages: slug ? { ...store.pages, [slug]: { ...page, [role]: mine } } : store.pages,
    })
  }

  resetAll(): void {
    this.before = this.state.store
    this.keep(EMPTY, true)
  }

  undo(): void {
    if (this.before) this.keep(this.before)
  }

  /** Gives the other three case studies what this one has for a role. */
  matchOthers(role: TypeRole): void {
    const { slug, store, base, width } = this.state
    const now = this.setting(role)
    const was = base[role.id]
    if (!slug || !now || !was) return
    const props: Prop[] = ['font', this.sizeProp, 'weight', 'leading', 'tracking']
    if (!role.twoVoices) props.push('style')
    if (now.font === 'fraunces') props.push('opsz', 'soft')
    if (role.measured) props.push('measure')
    const all: RoleChanges = { ...store.all[role.id] }
    for (const prop of props) {
      const key = prop === 'sizePhone' ? 'size' : prop
      all[prop] = { v: now[key], from: was[key], at: width, on: slug }
    }
    this.keep({ all: { ...store.all, [role.id]: all }, pages: this.without(store.pages, role.id) })
  }

  showOriginal(original: boolean): void {
    this.set({ original })
  }

  /* ---- on the page ------------------------------------------------------- */

  /** Outlines a role on the page, or nothing. */
  point(role: string | null): void {
    window.clearTimeout(this.flash)
    if (role === this.hot) return
    this.hot = role
    this.write()
  }

  private found(role: TypeRole): Element[] {
    const all = [role.sel, role.selOwnLeading].filter(Boolean).join(', ')
    return this.article ? [...this.article.querySelectorAll(all)] : []
  }

  /** The role of the text under an element: the closest one wins. */
  roleAt(target: Element): TypeRole | null {
    let best: { role: TypeRole; el: Element } | null = null
    for (const role of TYPE_ROLES) {
      const el = target.closest([role.sel, role.selOwnLeading].filter(Boolean).join(', '))
      if (el && this.article?.contains(el) && (!best || best.el.contains(el))) best = { role, el }
    }
    return best?.role ?? null
  }

  /** Brings a role on screen: the nearest one if none shows, or the next one along. */
  show(role: TypeRole, step: 'nearest' | 'next', smooth: boolean): void {
    const boxes = this.found(role).map((el) => ({ el, box: el.getBoundingClientRect() }))
    if (boxes.length === 0) return
    const tall = window.innerHeight
    const middle = tall / 2
    const centre = (b: { box: DOMRect }) => b.box.top + b.box.height / 2
    let to: { el: Element } | undefined
    if (step === 'nearest') {
      if (!boxes.some(({ box }) => box.bottom > 80 && box.top < tall - 40)) {
        to = boxes.reduce((a, b) => (Math.abs(centre(a) - middle) <= Math.abs(centre(b) - middle) ? a : b))
      }
    } else {
      to = boxes.find((b) => centre(b) > middle + 8) ?? boxes[0]
    }
    to?.el.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' })
    this.point(role.id)
    this.flash = window.setTimeout(() => this.point(null), 1100)
  }

  private write(): void {
    if (!this.sheet) return
    const { slug, original } = this.state
    const rules: string[] = []
    const scoped = (sel: string) => sel.split(', ').map((one) => `${ARTICLE} ${one}`).join(', ')
    if (slug && !original) {
      for (const role of TYPE_ROLES) {
        const css = this.css(role)
        if (css.length === 0) continue
        rules.push(`${scoped(role.sel)} { ${css.join(' ')} }`)
        if (role.selOwnLeading) {
          const own = css.filter((line) => !line.startsWith('line-height'))
          if (own.length > 0) rules.push(`${scoped(role.selOwnLeading)} { ${own.join(' ')} }`)
        }
        const measure = this.changesFor(role.id).measure
        if (measure) rules.push(`${ARTICLE} { --measure-reading: ${measure.v}px; }`)
      }
    }
    const hot = slug ? TYPE_ROLES.find((r) => r.id === this.hot) : undefined
    if (hot) {
      const every = [hot.sel, hot.selOwnLeading].filter(Boolean).join(', ')
      rules.push(`${scoped(every)} { outline: 1.5px solid var(--ink-lift) !important; outline-offset: 4px !important; }`)
    }
    this.sheet.textContent = rules.join('\n')
  }

  private css(role: TypeRole): string[] {
    const c = this.changesFor(role.id)
    const base = this.state.base[role.id]
    const now = this.setting(role)
    if (!base || !now) return []
    const lines: string[] = []
    const say = (name: string, value: string | number) => lines.push(`${name}: ${value} !important;`)
    if (c.font) say('font-family', FAMILY[now.font])
    if (c.style) say('font-style', now.style === 'italic' ? 'italic' : 'normal')
    if (c[this.sizeProp]) say('font-size', `${now.size}px`)
    if (c.weight) say('font-weight', now.weight)
    if (c.leading) say('line-height', now.leading)
    if (c.tracking) say('letter-spacing', `${now.tracking}em`)
    if (now.font === 'fraunces' ? c.opsz || c.soft : c.font) {
      const cut = `'opsz' ${now.opsz}, 'SOFT' ${now.soft}${now.wonk === null ? '' : `, 'WONK' ${now.wonk}`}`
      say('font-variation-settings', now.font === 'fraunces' ? cut : 'normal')
    }
    return lines
  }

  /* ---- to take away ------------------------------------------------------ */

  /** The changes in words, to paste into a message. */
  text(): string {
    const { store } = this.state
    const part = (heading: string, changes: Changes): string[] => {
      const lines = TYPE_ROLES.filter((r) => changes[r.id]).map(
        (r) => `- ${r.name}: ${PROPS.filter((p) => changes[r.id][p]).map((p) => said(p, changes[r.id][p]!)).join(', ')}`,
      )
      return lines.length > 0 ? ['', heading, ...lines] : []
    }
    return [
      'Case-study type changes, from the type panel (?tune=type)',
      ...part('All four case studies', store.all),
      ...CASE_STUDIES.flatMap((c) => part(`${c.name} only`, store.pages[c.slug] ?? {})),
    ].join('\n')
  }
}

// The panel holds one TypeTune, and its roles hold the stylesheets' class names,
// which change with every edit to them. A new version starts the page again; the
// changes are kept.
if (import.meta.hot) import.meta.hot.accept(() => window.location.reload())

const PROPS: Prop[] = ['font', 'style', 'size', 'sizePhone', 'weight', 'leading', 'tracking', 'opsz', 'soft', 'measure']

function said(prop: Prop, { v, from, at }: Change): string {
  const name = (value: Value) =>
    value === 'roman' ? 'upright' : typeof value === 'string' && value in FONT_NAME ? FONT_NAME[value as Font] : value
  // Matched to the others as it was: there is no "from" to give.
  const to = (unit = '') => (from === v ? `${name(v)}${unit}` : `${name(from)}${unit} → ${name(v)}${unit}`)
  switch (prop) {
    case 'font': return `font ${to()}`
    case 'style': return to()
    case 'size': return `size ${to('px')} (window ${at}px wide)`
    case 'sizePhone': return `phone size ${to('px')} (window ${at}px wide)`
    case 'weight': return `weight ${to()}`
    case 'leading': return `line height ${to()}`
    case 'tracking': return `letter spacing ${to('em')}`
    case 'opsz': return `optical size ${to()}`
    case 'soft': return `softness ${to()}`
    case 'measure': return `line length ${to('px')}`
  }
}
