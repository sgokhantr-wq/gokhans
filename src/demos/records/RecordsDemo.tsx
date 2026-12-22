import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Fallback } from '../../components/Fallback.tsx'
import { prefersStill, useScene } from '../../three/useScene.ts'
import { ask, date, QUESTIONS, RECORDS } from './records.ts'
import type { AudienceScene } from './scene.ts'

const SHOWN = 3

/** Ask the records a question. The answer names the ones it came from, or says there are none. */
export function RecordsDemo() {
  const [asked, setAsked] = useState<number | null>(null)
  const [reading, setReading] = useState(false)
  const tip = useRef<HTMLDivElement>(null)
  const result = useMemo(() => (asked === null ? null : ask(QUESTIONS[asked])), [asked])

  const mount = useCallback(async (canvas: HTMLCanvasElement): Promise<AudienceScene> => {
    const { mountAudience } = await import('./scene.ts')
    return mountAudience(canvas, tip.current!, prefersStill())
  }, [])
  const { canvas, scene, state } = useScene(mount)
  useEffect(() => scene.current?.ask(result && result.found.map((r) => r.id)), [result, scene, state])
  useEffect(() => {
    if (!reading) return
    const later = setTimeout(() => setReading(false), prefersStill() ? 0 : 1500)
    return () => clearTimeout(later)
  }, [reading, asked])

  return (
    <div className="demo audience" data-state={state}>
      <div className="stage">
        <canvas ref={canvas} role="img" aria-label="Hundreds of small record cards seated in curved rows, like an audience at night." />
        <Fallback name="ask" state={state} />
        <div className="tip" ref={tip} hidden />
      </div>
      <div className="podium">
        <div className="answer" aria-live="polite">
          {!result && <p className="says">{RECORDS.length} records are listening.</p>}
          {result && reading && <p className="says">Asking all {RECORDS.length}…</p>}
          {result && !reading && (
            <>
              <p className="says">{result.answer}</p>
              {result.found.length > 0 && (
                <ul>
                  {result.found.slice(-SHOWN).reverse().map((r) => (
                    <li key={r.id} data-kind={r.kind}>
                      {date(r.day)}, {r.place}: {r.text}
                    </li>
                  ))}
                  {result.found.length > SHOWN && <li>and {result.found.length - SHOWN} more</li>}
                </ul>
              )}
            </>
          )}
        </div>
        <div className="buttons">
          {QUESTIONS.map((q, i) => (
            <button
              key={q.asks}
              type="button"
              className="button ask-one"
              aria-pressed={asked === i}
              onClick={() => {
                setAsked(i)
                setReading(true)
              }}
            >
              {q.asks}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
