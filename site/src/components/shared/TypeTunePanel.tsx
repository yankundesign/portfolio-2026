import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { CASE_STUDIES, TYPE_ROLES, type RoleGroup, type TypeRole } from '../project/typeRoles'
import { TypeTune, type Font, type Prop, type Scope, type Setting, type Value } from '../../interactions/typeTune'
import { useReducedMotion } from '../../interactions/useReducedMotion'
import s from './TypeTunePanel.module.css'

/**
 * The type panel: ?tune=type on a case study. Choose a kind of text from the
 * list, or pick it off the page, and set it. What it does to the page is all in
 * TypeTune; this is its face.
 */

const GROUPS: RoleGroup[] = ['Large', 'Lines', 'Small words', 'Reading', 'Labels']
const PLACE = 'type-tune:place'
const WEIGHTS = ['Thin', 'ExtraLight', 'Light', 'Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold', 'Black']

/** 200 is ExtraLight; 460 is between two names. */
function weightName(weight: number): string {
  const at = weight / 100 - 1
  const low = WEIGHTS[Math.max(0, Math.floor(at))]
  const high = WEIGHTS[Math.min(WEIGHTS.length - 1, Math.ceil(at))]
  return low === high ? low : `${low} to ${high}`
}

const trim = (n: number, places: number) => String(Number(n.toFixed(places)))

/* ---- parts ---------------------------------------------------------------- */

interface NumberRowProps {
  label: string
  value: number
  was: number
  changed: boolean
  min: number
  max: number
  step: number
  unit?: string
  places: number
  note?: string
  onChange: (value: number) => void
  onReset: () => void
}

function NumberRow(p: NumberRowProps) {
  // What is being typed, until it is a number in range.
  const [draft, setDraft] = useState<string | null>(null)
  const type = (text: string) => {
    setDraft(text)
    const n = Number(text)
    if (text.trim() !== '' && Number.isFinite(n) && n >= p.min && n <= p.max) p.onChange(n)
  }
  return (
    <div className={s.row}>
      <RowLabel label={p.label} was={p.changed ? `${trim(p.was, p.places)}${p.unit ?? ''}` : undefined} onReset={p.onReset} />
      <input
        className={s.range}
        style={{ '--was': (p.was - p.min) / (p.max - p.min) } as CSSProperties}
        data-changed={p.changed || undefined}
        type="range"
        aria-label={p.label}
        min={p.min}
        max={p.max}
        step={p.step}
        value={p.value}
        onChange={(e) => p.onChange(Number(e.target.value))}
      />
      <span className={s.number}>
        <input
          type="number"
          aria-label={`${p.label}, ${p.unit || 'number'}`}
          min={p.min}
          max={p.max}
          step={p.step}
          value={draft ?? trim(p.value, p.places)}
          onChange={(e) => type(e.target.value)}
          onBlur={() => setDraft(null)}
        />
        <span className={s.unit}>{p.unit}</span>
      </span>
      {p.note && <p className={s.note}>{p.note}</p>}
    </div>
  )
}

/** A row's name. Once the row is changed, it puts it back; nothing moves. */
function RowLabel({ label, was, onReset }: { label: string; was?: string; onReset?: () => void }) {
  if (!was || !onReset) return <span>{label}</span>
  return (
    <button type="button" className={s.changed} onClick={onReset} title={`Was ${was}. Put it back.`}>
      {label} <span aria-hidden="true">↺</span>
      <span className={s.vh}>, was {was}. Put it back.</span>
    </button>
  )
}

interface ChoiceRowProps<T extends string> {
  label: string
  value: T
  options: Array<{ value: T; name: string; disabled?: string }>
  was?: string
  onChange: (value: T) => void
  onReset?: () => void
}

function ChoiceRow<T extends string>({ label, value, options, was, onChange, onReset }: ChoiceRowProps<T>) {
  return (
    <div className={s.row} role="group" aria-label={label}>
      <RowLabel label={label} was={was} onReset={onReset} />
      <span className={s.choice}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            disabled={Boolean(o.disabled)}
            title={o.disabled}
            onClick={() => onChange(o.value)}
          >
            {o.name}
          </button>
        ))}
      </span>
    </div>
  )
}

/* ---- the controls for one kind of text ------------------------------------- */

const FONTS: Array<{ value: Font; name: string }> = [
  { value: 'fraunces', name: 'Fraunces' },
  { value: 'geist', name: 'Geist' },
  { value: 'mono', name: 'Mono' },
]

interface ControlsProps {
  tune: TypeTune
  role: TypeRole
  now: Setting
  base: Setting
  scope: Scope
}

function Controls({ tune, role, now, base, scope }: ControlsProps) {
  const changed = tune.changed(role)
  const set = (prop: Prop, value: Value) => tune.change(role, prop, value, scope)
  const number = (prop: Prop, key: 'size' | 'weight' | 'leading' | 'tracking' | 'opsz' | 'soft' | 'measure') => ({
    value: now[key],
    was: base[key],
    changed: changed.has(prop),
    onChange: (value: number) => set(prop, value),
    onReset: () => tune.reset(role.id, prop),
  })
  const size = tune.sizeProp
  return (
    <>
      <ChoiceRow
        label="Font"
        value={now.font}
        options={FONTS}
        was={changed.has('font') ? FONTS.find((f) => f.value === base.font)?.name : undefined}
        onChange={(font) => set('font', font)}
        onReset={() => tune.reset(role.id, 'font')}
      />
      {!role.twoVoices && (
        <ChoiceRow
          label="Style"
          value={now.style}
          options={[
            { value: 'roman', name: 'Upright' },
            { value: 'italic', name: 'Italic', disabled: now.font === 'mono' ? 'The site has no italic for JetBrains Mono' : undefined },
          ]}
          was={changed.has('style') ? (base.style === 'roman' ? 'upright' : 'italic') : undefined}
          onChange={(style) => set('style', style)}
          onReset={() => tune.reset(role.id, 'style')}
        />
      )}
      <NumberRow
        label="Size"
        {...number(size, 'size')}
        min={8}
        max={role.maxSize}
        step={role.maxSize > 64 ? 1 : 0.5}
        places={1}
        unit="px"
        note={size === 'sizePhone' ? 'on phones' : 'on desktop'}
      />
      <NumberRow
        label="Weight"
        {...number('weight', 'weight')}
        min={100}
        max={now.font === 'mono' ? 800 : 900}
        step={10}
        places={0}
        note={weightName(now.weight)}
      />
      <NumberRow label="Line height" {...number('leading', 'leading')} min={0.8} max={2.2} step={0.01} places={3} />
      <NumberRow label="Spacing" {...number('tracking', 'tracking')} min={-0.08} max={0.16} step={0.001} places={3} unit="em" />
      {role.measured && (
        <NumberRow label="Line length" {...number('measure', 'measure')} min={280} max={900} step={4} places={0} unit="px" />
      )}
      {now.font === 'fraunces' && (
        <>
          <NumberRow label="Optical size" {...number('opsz', 'opsz')} min={9} max={144} step={1} places={0} />
          <NumberRow label="Softness" {...number('soft', 'soft')} min={0} max={100} step={1} places={0} />
        </>
      )}
    </>
  )
}

/* ---- the panel -------------------------------------------------------------- */

interface Place { x: number; y: number }

function keptPlace(): Place | null {
  try {
    const place = JSON.parse(localStorage.getItem(PLACE) ?? 'null') as Place | null
    return place && Number.isFinite(place.x) && Number.isFinite(place.y) ? place : null
  } catch {
    return null
  }
}

export default function TypeTunePanel() {
  const [tune] = useState(() => new TypeTune())
  const state = useSyncExternalStore(tune.subscribe, tune.getState)
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(true)
  const [roleId, setRoleId] = useState<string | null>(null)
  const [scope, setScope] = useState<Scope>('all')
  const [picking, setPicking] = useState(false)
  const [said, setSaid] = useState<'copied' | 'by-hand' | null>(null)
  const [place, setPlace] = useState<Place | null>(keptPlace)
  const panel = useRef<HTMLElement>(null)
  const grab = useRef<Place | null>(null)

  useEffect(() => tune.start(), [tune])

  // Picking: the page is only looked at, so a click on it does nothing else.
  useEffect(() => {
    if (!picking) return
    const outside = (e: Event): Element | null =>
      e.target instanceof Element && !panel.current?.contains(e.target) ? e.target : null
    const over = (e: Event) => {
      const target = outside(e)
      tune.point(target ? (tune.roleAt(target)?.id ?? null) : null)
    }
    const click = (e: Event) => {
      const target = outside(e)
      if (!target) return
      e.preventDefault()
      e.stopPropagation()
      const role = tune.roleAt(target)
      if (!role) return
      setRoleId(role.id)
      setPicking(false)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setPicking(false)
    }
    document.documentElement.dataset.typePicking = ''
    document.addEventListener('pointermove', over, true)
    document.addEventListener('click', click, true)
    document.addEventListener('keydown', key, true)
    return () => {
      delete document.documentElement.dataset.typePicking
      document.removeEventListener('pointermove', over, true)
      document.removeEventListener('click', click, true)
      document.removeEventListener('keydown', key, true)
      tune.point(null)
    }
  }, [picking, tune])

  // Picked off the page, a role may be out of sight in the list.
  useEffect(() => {
    panel.current?.querySelector('[data-role][aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [roleId])

  const role = TYPE_ROLES.find((r) => r.id === roleId)
  const now = role ? tune.setting(role) : null
  const count = tune.count()
  const here = CASE_STUDIES.find((c) => c.slug === state.slug)

  const choose = (next: TypeRole) => {
    setRoleId(next.id)
    setPicking(false)
    tune.show(next, 'nearest', !reduced)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(tune.text())
      setSaid('copied')
      window.setTimeout(() => setSaid(null), 1800)
    } catch {
      setSaid('by-hand')
    }
  }

  const drag = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if ((e.target as Element).closest('button') || !panel.current) return
      const box = panel.current.getBoundingClientRect()
      grab.current = { x: e.clientX - box.left, y: e.clientY - box.top }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (!grab.current || !panel.current) return
      const { offsetWidth } = panel.current
      setPlace({
        x: Math.min(window.innerWidth - offsetWidth, Math.max(0, e.clientX - grab.current.x)),
        y: Math.min(window.innerHeight - 48, Math.max(0, e.clientY - grab.current.y)),
      })
    },
    onPointerUp: () => {
      if (grab.current && place) localStorage.setItem(PLACE, JSON.stringify(place))
      grab.current = null
    },
    onDoubleClick: () => {
      localStorage.removeItem(PLACE)
      setPlace(null)
    },
  }

  if (!open) {
    return (
      <button type="button" className={s.pill} onClick={() => setOpen(true)}>
        Type{count > 0 && <span className={s.pillCount}>{count} changed</span>}
      </button>
    )
  }

  // A wide window's place may be off a narrower one: hold it to what is on screen.
  const at = place && state.layout === 'desktop'
    ? { left: `min(${place.x}px, calc(100vw - 336px))`, top: `min(${place.y}px, calc(100vh - 120px))`, right: 'auto', maxHeight: `calc(100vh - min(${place.y}px, calc(100vh - 120px)) - 12px)` }
    : undefined

  return (
    <aside ref={panel} className={s.panel} style={at} aria-label="Type panel">
      <header className={s.header} {...drag} title="Drag to move. Double-click to put it back.">
        <h2>Type</h2>
        <span className={s.window}>{state.width}px wide</span>
        <button type="button" aria-pressed={state.original} disabled={count === 0} onClick={() => tune.showOriginal(!state.original)}>
          Original
        </button>
        <button type="button" onClick={() => { setPicking(false); setOpen(false) }}>Hide</button>
      </header>

      <nav className={s.pages} aria-label="Case studies">
        {CASE_STUDIES.map((c) => (
          <Link key={c.slug} to={`/works/${c.slug}?tune=type`} aria-current={c.slug === state.slug ? 'page' : undefined}>
            {c.short}
          </Link>
        ))}
      </nav>

      {!here ? (
        <p className={s.empty}>Open one of the four case studies to set its type.</p>
      ) : (
        <div className={s.scroll}>
          <button type="button" className={s.pick} aria-pressed={picking} onClick={() => setPicking(!picking)}>
            {picking ? 'Click some text · Esc to stop' : 'Pick text on the page'}
          </button>

          <div className={s.list} onPointerLeave={() => tune.point(null)}>
            {GROUPS.map((group) => (
              <section key={group} aria-label={group}>
                <h3>{group}</h3>
                {TYPE_ROLES.filter((r) => r.group === group).map((r) => {
                  const set = tune.setting(r)
                  return (
                    <button
                      key={r.id}
                      type="button"
                      className={s.role}
                      data-role={r.id}
                      aria-pressed={r.id === roleId}
                      disabled={!set}
                      data-changed={tune.touched(r.id) || undefined}
                      onPointerEnter={() => tune.point(r.id)}
                      onClick={() => choose(r)}
                    >
                      <span>{r.name}</span>
                      <span className={s.value}>{set ? `${trim(set.size, 1)} · ${set.weight}` : 'not here'}</span>
                    </button>
                  )
                })}
              </section>
            ))}
          </div>

          {role && now ? (
            <section className={s.controls} aria-label={role.name}>
              <div className={s.controlsHead}>
                <h3>{role.name}</h3>
                <button type="button" onClick={() => tune.show(role, 'next', !reduced)}>
                  {state.counts[role.id] > 1 ? `Next of ${state.counts[role.id]} ↓` : 'Find it ↓'}
                </button>
              </div>
              <Controls key={role.id} tune={tune} role={role} now={now} base={state.base[role.id]} scope={scope} />
              <ChoiceRow
                label="Change"
                value={scope}
                options={[{ value: 'all', name: 'All four' }, { value: 'page', name: `${here.short} only` }]}
                onChange={setScope}
              />
              <div className={s.actions}>
                <button
                  type="button"
                  title={`Gives this ${state.layout === 'phone' ? 'phone' : 'desktop'} setting to the other three case studies`}
                  onClick={() => tune.matchOthers(role)}
                >Match the other three to this</button>
                <button type="button" disabled={!tune.touched(role.id)} onClick={() => tune.reset(role.id)}>Reset</button>
              </div>
            </section>
          ) : (
            <p className={s.empty}>
              {role ? `${role.name} is not on this page.` : 'Choose a kind of text above, or pick it on the page.'}
            </p>
          )}
        </div>
      )}

      <footer className={s.footer}>
        <button type="button" className={s.copy} disabled={count === 0} onClick={copy}>
          {said === 'copied' ? 'Copied' : count === 0 ? 'No changes yet' : `Copy ${count} ${count === 1 ? 'change' : 'changes'}`}
        </button>
        {state.canUndo ? (
          <button type="button" onClick={() => tune.undo()}>Undo reset</button>
        ) : (
          <button type="button" disabled={count === 0} onClick={() => tune.resetAll()}>Reset all</button>
        )}
      </footer>

      {said === 'by-hand' && (
        <div className={s.byHand}>
          <p>The browser wouldn’t copy it. Select it here instead.</p>
          <textarea readOnly rows={7} value={tune.text()} onFocus={(e) => e.currentTarget.select()} aria-label="Changes" />
          <button type="button" onClick={() => setSaid(null)}>Done</button>
        </div>
      )}
    </aside>
  )
}
