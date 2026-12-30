import list from '../components/notebook/WorksList.module.css'
import { WORKS } from '../data/works'

/**
 * SpaceTune: what the spacing panel (?tune=space) does to the works page.
 *
 * The page's spaces are custom properties at the top of WorksList.module.css.
 * This writes others over them as a single <style>, for the notebook's pages
 * and the print on the cover's lining alike. What a space is without a change
 * is always read from the page, so the panel can't drift from the stylesheet.
 *
 * On the notebook a space is a part of the spread (cqw) and grows with the
 * book; on a phone it is px. The two are kept apart. Changes stay in this
 * browser (localStorage) until they are made in the stylesheet by hand.
 */

export type SpaceKey = 'across' | 'down' | 'words' | 'side' | 'top' | 'foot'
export type SpaceLayout = 'book' | 'phone'

export interface Space {
  key: SpaceKey
  name: string
  unit: 'cqw' | 'px'
  /** In its own unit. */
  min: number
  max: number
  /** What it was before the spaces were opened up (2026-12-29): `1×` in the panel. */
  before?: number
  note?: string
}

export const SPACES: Record<SpaceLayout, readonly Space[]> = {
  book: [
    { key: 'across', name: 'Side by side', unit: 'cqw', min: 0, max: 5, before: 1.2 },
    { key: 'down', name: 'Row to row', unit: 'cqw', min: 0, max: 5, before: 1.35 },
    { key: 'words', name: 'Above words', unit: 'px', min: 0, max: 24 },
    { key: 'side', name: 'Sides', unit: 'cqw', min: 2, max: 8, note: 'of both pages, together' },
    { key: 'top', name: 'Top', unit: 'cqw', min: 3, max: 10 },
    { key: 'foot', name: 'Foot', unit: 'cqw', min: 2, max: 9 },
  ],
  phone: [
    { key: 'across', name: 'Side by side', unit: 'px', min: 0, max: 48, before: 12 },
    { key: 'down', name: 'Row to row', unit: 'px', min: 0, max: 72, before: 20 },
    { key: 'words', name: 'Above words', unit: 'px', min: 0, max: 24 },
  ],
}

type Values = Partial<Record<SpaceKey, number>>
interface Change { v: number; /** What the stylesheet had. */ from: number }
type Store = Record<SpaceLayout, Partial<Record<SpaceKey, Change>>>

export interface SpaceState {
  /** Which of the two is on the page; null when neither is. */
  layout: SpaceLayout | null
  width: number
  height: number
  /** px in 1cqw: a hundredth of the open spread. */
  cqw: number
  /** What the stylesheet sets. */
  base: Values
  store: Store
  /** Showing the page without the changes. */
  original: boolean
  canUndo: boolean
  /** A small cover, in px. */
  small: { w: number; h: number } | null
  /** Works with a line that no longer fits its cover's width. */
  cut: string[]
}

const KEY = 'space-tune:v1'
const EMPTY: Store = { book: {}, phone: {} }
const SEL: Record<SpaceLayout, string> = {
  book: `.${list.works}:not(.${list.phone})`,
  phone: `.${list.works}.${list.phone}`,
}
const round = (n: number, places: number) => Number(n.toFixed(places))

function load(): Store {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Store | null
    if (kept?.book && kept.phone) return kept
  } catch {
    /* unreadable: start clean */
  }
  return EMPTY
}

/** The list a reader sees: the one with all six (the lining has the left page's two), so the one with the last of them. */
const LAST = WORKS[WORKS.length - 1].slug
const seen = () => document.querySelector(`.${list.works} [data-work="${LAST}"]`)?.closest<HTMLElement>(`.${list.works}`) ?? null

export class SpaceTune {
  private state: SpaceState = {
    layout: null, width: 0, height: 0, cqw: 0, base: {}, store: load(), original: false, canUndo: false, small: null, cut: [],
  }
  private listeners = new Set<() => void>()
  private sheet: HTMLStyleElement | null = null
  private works: HTMLElement | null = null
  private before: Store | null = null
  private wait = 0

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getState = (): SpaceState => this.state

  /** Puts the stylesheet on the page and follows the list as it comes, goes and is resized. */
  start(): () => void {
    const sheet = document.createElement('style')
    sheet.dataset.spaceTune = ''
    document.head.append(sheet)
    this.sheet = sheet

    const watch = new MutationObserver(() => { if (seen() !== this.works) this.look() })
    watch.observe(document.body, { childList: true, subtree: true })
    window.addEventListener('resize', this.later)
    void document.fonts.ready.then(this.later)
    this.look()

    return () => {
      watch.disconnect()
      window.removeEventListener('resize', this.later)
      window.clearTimeout(this.wait)
      sheet.remove()
      this.sheet = null
      this.works = null
    }
  }

  /** The changes, less those the stylesheet has now: they have been made. */
  private unmade(layout: SpaceLayout, base: Values): Store {
    const { store } = this.state
    const left = SPACES[layout].flatMap(({ key }) => {
      const change = store[layout][key]
      return change && change.v !== base[key] ? [[key, change] as const] : []
    })
    return { ...store, [layout]: Object.fromEntries(left) }
  }

  /** After the notebook has taken its new size. */
  private later = (): void => {
    window.clearTimeout(this.wait)
    this.wait = window.setTimeout(() => { if (this.sheet) this.look() }, 60)
  }

  /** Reads what the stylesheet sets, with the changes lifted for the moment. */
  private look(): void {
    const works = seen()
    this.works = works
    const layout: SpaceLayout | null = works && (works.classList.contains(list.phone) ? 'phone' : 'book')
    const base: Values = {}
    if (works && layout && this.sheet) {
      this.sheet.disabled = true
      const css = getComputedStyle(works)
      for (const { key } of SPACES[layout]) base[key] = parseFloat(css.getPropertyValue(`--${key}`))
      this.sheet.disabled = false
    }
    this.set({
      layout,
      base,
      store: layout ? this.unmade(layout, base) : this.state.store,
      width: window.innerWidth,
      height: window.innerHeight,
      cqw: works && layout === 'book' ? works.offsetWidth / 100 : 0,
    })
  }

  private set(next: Partial<SpaceState>): void {
    this.state = { ...this.state, ...next }
    this.write()
    this.state = { ...this.state, ...this.measure() }
    this.listeners.forEach((listener) => listener())
  }

  private write(): void {
    if (!this.sheet) return
    const { store, original } = this.state
    const rule = (layout: SpaceLayout) => {
      const set = SPACES[layout].flatMap(({ key, unit }) => {
        const change = store[layout][key]
        return change ? [`--${key}: ${change.v}${unit};`] : []
      })
      return set.length > 0 ? `${SEL[layout]} { ${set.join(' ')} }` : ''
    }
    this.sheet.textContent = original ? '' : [rule('book'), rule('phone')].filter(Boolean).join('\n')
  }

  /** What the spaces leave: a small cover's size, and the lines that no longer fit. Layout sizes, so the book may be turning. */
  private measure(): Pick<SpaceState, 'small' | 'cut'> {
    if (!this.works) return { small: null, cut: [] }
    const cover = this.works.querySelector<HTMLElement>('li:not([data-large]) [data-cover]')
    const over = (el: Element | null) => el !== null && el.scrollWidth > el.clientWidth
    const cut = [...this.works.children].flatMap((li) => {
      const name = li.querySelector(`.${list.name}`)
      return over(name) || over(li.querySelector(`.${list.say}`)) ? [name?.textContent ?? ''] : []
    })
    return { small: cover && { w: cover.offsetWidth, h: cover.offsetHeight }, cut }
  }

  /* ---- what is set ------------------------------------------------------- */

  /** A space as it is set now, in its own unit. */
  value(key: SpaceKey): number {
    const { layout, store, base } = this.state
    return (layout && store[layout][key]?.v) ?? base[key] ?? 0
  }

  changed(key: SpaceKey): boolean {
    return this.value(key) !== this.state.base[key]
  }

  /** px in one of a space's units, in this window. */
  px(space: Space): number {
    return space.unit === 'cqw' ? this.state.cqw : 1
  }

  /** How many times what it was, for a space that has a `before`. */
  times(space: Space): number | null {
    return space.before ? round(this.value(space.key) / space.before, 2) : null
  }

  count(): number {
    const { store } = this.state
    return Object.values(store).reduce((n, changes) => n + Object.keys(changes).length, 0)
  }

  /* ---- changing it ------------------------------------------------------- */

  private keep(store: Store, canUndo = false): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(store))
    } catch {
      /* no storage: the changes last as long as the page */
    }
    if (!canUndo) this.before = null
    this.set({ store, canUndo, original: false })
  }

  /** Sets spaces, in their own units. One set to what the stylesheet has is no change. */
  change(values: Values): void {
    const { layout, base, store } = this.state
    if (!layout) return
    const next = { ...store[layout] }
    for (const { key } of SPACES[layout]) {
      const v = values[key], from = base[key]
      if (v === undefined || from === undefined) continue
      if (round(v, 3) === from) delete next[key]
      else next[key] = { v: round(v, 3), from }
    }
    this.keep({ ...store, [layout]: next })
  }

  /** Both spaces between projects, at so many times what they were. */
  scale(times: number): void {
    const { layout } = this.state
    if (!layout) return
    this.change(Object.fromEntries(SPACES[layout].flatMap((s) => (s.before ? [[s.key, s.before * times]] : []))))
  }

  reset(key: SpaceKey): void {
    const from = this.state.base[key]
    if (from !== undefined) this.change({ [key]: from })
  }

  resetAll(): void {
    this.before = this.state.store
    this.keep(EMPTY, true)
  }

  undo(): void {
    if (this.before) this.keep(this.before)
  }

  showOriginal(original: boolean): void {
    this.set({ original })
  }

  /** The changes in words and as CSS, to paste into a message. */
  text(): string {
    const { store, layout: here, width, height } = this.state
    const part = (layout: SpaceLayout, heading: string): string[] => {
      const lines = SPACES[layout].flatMap((space) => {
        const change = store[layout][space.key]
        if (!change) return []
        const px = layout === here && space.unit === 'cqw' ? ` (${round(change.v * this.px(space), 1)}px in a ${width} × ${height} window)` : ''
        return [`- ${space.name}: --${space.key}: ${change.from}${space.unit} → ${change.v}${space.unit}${px}`]
      })
      return lines.length > 0 ? ['', heading, ...lines] : []
    }
    return [
      'Works page spacing, from the spacing panel (?tune=space). Set in WorksList.module.css',
      ...part('book', 'The notebook (.works)'),
      ...part('phone', 'Phones (.phone)'),
    ].join('\n')
  }
}

// The class names here change with every edit to the list's stylesheet. A new
// version starts the page again; the changes are kept.
if (import.meta.hot) import.meta.hot.accept(() => window.location.reload())
