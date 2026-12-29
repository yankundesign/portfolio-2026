import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useLocation } from 'react-router'
import { SPACES, SpaceTune, type Space } from '../../interactions/spaceTune'
import { useTunePlace } from '../../interactions/useTunePlace'
import { ChoiceRow, NumberRow } from './TuneRows'
import s from './TunePanel.module.css'

/**
 * The spacing panel: ?tune=space on the works page. The spaces between the six
 * projects and around them, in px as they are in this window. What it does to
 * the page is all in SpaceTune; this is its face. It stands on the left, where
 * the right page's four covers, with a space each way, are in the open.
 */

const TIMES = ['1', '1.25', '1.5', '1.75', '2']

function Row({ tune, space }: { tune: SpaceTune; space: Space }) {
  const { base } = tune.getState()
  const px = tune.px(space)
  const times = tune.times(space)
  return (
    <NumberRow
      label={space.name}
      value={tune.value(space.key) * px}
      was={(base[space.key] ?? 0) * px}
      changed={tune.changed(space.key)}
      min={Math.round(space.min * px)}
      max={Math.round(space.max * px)}
      step={0.5}
      places={1}
      unit="px"
      note={times === null ? space.note : `${times}× what it was`}
      onChange={(n) => tune.change({ [space.key]: n / px })}
      onReset={() => tune.reset(space.key)}
    />
  )
}

export default function SpaceTunePanel() {
  const [tune] = useState(() => new SpaceTune())
  const state = useSyncExternalStore(tune.subscribe, tune.getState)
  const { pathname } = useLocation()
  const [open, setOpen] = useState(true)
  const [said, setSaid] = useState<'copied' | 'by-hand' | null>(null)
  const panel = useRef<HTMLElement>(null)
  const { at, drag } = useTunePlace('space-tune:place', panel)

  useEffect(() => tune.start(), [tune])

  const count = tune.count()
  const here = pathname.replace(/\/+$/, '') === '/works' ? state.layout : null
  const spaces = here ? SPACES[here] : []
  const between = spaces.filter((space) => space.before)
  const around = spaces.filter((space) => !space.before)
  const both = between.map((space) => tune.times(space))

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(tune.text())
      setSaid('copied')
      window.setTimeout(() => setSaid(null), 1800)
    } catch {
      setSaid('by-hand')
    }
  }

  if (!open) {
    return (
      <button type="button" className={`${s.pill} ${s.left}`} onClick={() => setOpen(true)}>
        Spacing{count > 0 && <span className={s.pillCount}>{count} changed</span>}
      </button>
    )
  }

  return (
    <aside
      ref={panel}
      className={`${s.panel} ${s.left}`}
      style={state.layout === 'phone' ? undefined : at}
      aria-label="Spacing panel"
      // Esc closes the notebook; from in here it doesn't.
      onKeyDown={(e) => { if (e.key === 'Escape') e.stopPropagation() }}
    >
      <header className={s.header} {...drag} title="Drag to move. Double-click to put it back.">
        <h2>Spacing</h2>
        <span className={s.window}>{state.width} × {state.height}</span>
        <button type="button" aria-pressed={state.original} disabled={count === 0} title="The page without your changes" onClick={() => tune.showOriginal(!state.original)}>
          Original
        </button>
        <button type="button" onClick={() => setOpen(false)}>Hide</button>
      </header>

      {here ? (
        <div className={s.scroll}>
          <section className={s.controls} aria-label="Between projects">
            <div className={s.controlsHead}><h3>Between projects</h3></div>
            <ChoiceRow
              label="Both"
              value={both.every((times) => times === both[0]) ? String(both[0]) : ''}
              options={TIMES.map((value) => ({ value, name: `${value}×` }))}
              onChange={(value) => tune.scale(Number(value))}
            />
            {between.map((space) => <Row key={space.key} tune={tune} space={space} />)}
          </section>
          <section className={s.controls} aria-label="Around them">
            <div className={s.controlsHead}><h3>Around them</h3></div>
            {around.map((space) => <Row key={space.key} tune={tune} space={space} />)}
          </section>
          <p className={s.remains} data-cut={state.cut.length > 0 || undefined}>
            {state.small && <span>Small cover {state.small.w} × {state.small.h}px</span>}
            <span>{state.cut.length > 0 ? `Too narrow for its words: ${state.cut.join(', ')}` : 'Every line fits'}</span>
          </p>
        </div>
      ) : (
        <p className={s.empty}>This sets the works page. <Link to="/works?tune=space">Open it</Link></p>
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
