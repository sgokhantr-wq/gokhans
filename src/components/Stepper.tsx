interface Props {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
}

/** A number with a button on each side. */
export function Stepper({ label, value, min, max, step = 1, onChange }: Props) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`Fewer: ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m3 8h10" />
        </svg>
      </button>
      <output aria-live="polite">
        {label} <b>{value}</b>
      </output>
      <button type="button" aria-label={`More: ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m3 8h10M8 3v10" />
        </svg>
      </button>
    </div>
  )
}
