import { useState, type CSSProperties } from 'react'
import s from './TunePanel.module.css'

/**
 * The rows of the tuning panels (TypeTunePanel, SpaceTunePanel): a number with
 * its slider, and a choice of a few. A changed row's name puts it back.
 */

const trim = (n: number, places: number) => String(Number(n.toFixed(places)))

export interface NumberRowProps {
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

export function NumberRow(p: NumberRowProps) {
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

export interface ChoiceRowProps<T extends string> {
  label: string
  value: T
  options: Array<{ value: T; name: string; disabled?: string }>
  was?: string
  onChange: (value: T) => void
  onReset?: () => void
}

export function ChoiceRow<T extends string>({ label, value, options, was, onChange, onReset }: ChoiceRowProps<T>) {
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
