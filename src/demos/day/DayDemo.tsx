import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Fallback } from '../../components/Fallback.tsx'
import { dayClock } from '../../clock.ts'
import { CREW } from '../../palette.ts'
import { prefersStill, useScene } from '../../three/useScene.ts'
import { DAY, JOBS, PLANNED, SETBACK, clock, lateJobs, replan, timetable, type Leg } from './plan.ts'
import { PLACES, type PlaceId } from './roads.ts'
import type { DayScene } from './scene.ts'

const SCALE = { from: 6, to: 18 }
const at = (hour: number) => (hour - SCALE.from) / (SCALE.to - SCALE.from)
const HOURS = [6, 8, 10, 12, 14, 16, 18]
const WORDS = ['No', 'One', 'Two', 'Three', 'Four']

type Mode = 'planned' | 'setback' | 'replanned'

const extra = { [SETBACK.job]: SETBACK.hours }
const REPLANNED = replan(PLANNED, SETBACK.knownAt, extra)
const DAYS = {
  planned: timetable(PLANNED),
  setback: timetable(PLANNED, extra),
  replanned: timetable(REPLANNED, extra),
}
const LATE = lateJobs(DAYS.setback)

const SAYS: Record<Mode, { text: string; action: string }> = {
  planned: {
    text: `${JOBS.length} jobs, ${CREW.length} crews, home by 5 PM. Drag the clock, or pick a job to visit it.`,
    action: 'Make the school job run late',
  },
  setback: {
    text: `The school needs ${SETBACK.hours} more hours. ${WORDS[LATE.length]} other jobs will miss their time.`,
    action: 'Replan the day',
  },
  replanned: {
    text: `${WORDS[LATE.length]} jobs moved to other crews. Nothing is late.`,
    action: 'Start over',
  },
}

/** The town, the schedule that drives it, and the controls to upset both. */
export function DayDemo() {
  const [mode, setMode] = useState<Mode>('planned')
  const [playing, setPlaying] = useState(false)
  const [visiting, setVisiting] = useState<string | null>(null)
  const town = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const range = useRef<HTMLInputElement>(null)
  const time = useRef<HTMLSpanElement>(null)
  const pins = useRef(new Map<PlaceId, HTMLElement>())
  const touched = useRef(false)
  const day = DAYS[mode]

  /** Shows an hour everywhere outside the 3D picture. Runs on every frame, so it skips React. */
  const show = useCallback((hour: number) => {
    card.current?.style.setProperty('--now', Math.min(1, Math.max(0, at(hour))).toFixed(4))
    // The brighter the sky, the more the headline needs a deeper blue behind it.
    const light = Math.min(1, Math.max(0, (hour - 6.1) / 1.6), Math.max(0, (18.6 - hour) / 1.6))
    town.current?.style.setProperty('--light', light.toFixed(2))
    const text = clock(Math.round(hour * 12) / 12)
    if (time.current && time.current.textContent !== text) {
      time.current.textContent = text
      range.current?.setAttribute('aria-valuetext', text)
    }
    if (range.current) range.current.value = String(hour)
    dayClock.tell('dawn', hour)
  }, [])

  const mount = useCallback(
    async (canvas: HTMLCanvasElement): Promise<DayScene> => {
      const { mountDay } = await import('./scene.ts')
      return mountDay({
        canvas,
        pins: pins.current,
        day: DAYS.planned,
        clear: () => {
          const y = canvas.getBoundingClientRect().top
          const words = canvas.closest('.hero')!.querySelector('.hero-words')!.getBoundingClientRect()
          const board = card.current!.getBoundingClientRect()
          // On wide screens the headline steps aside when the camera moves in.
          return [window.innerWidth < 960 ? words.bottom - y : 64, board.top - y]
        },
        on: { hour: show, ready: () => canvas.parentElement!.classList.add('ready') },
      })
    },
    [show],
  )
  const { canvas, scene, state } = useScene(mount)

  useEffect(() => scene.current?.setDay(day), [day, scene, state])
  useEffect(() => scene.current?.setPlaying(playing), [playing, scene, state])

  // The day starts by itself, unless the visitor got there first or prefers a still page.
  useEffect(() => {
    if (state !== 'live' || prefersStill()) return
    const wait = setTimeout(() => !touched.current && setPlaying(true), 2600)
    return () => clearTimeout(wait)
  }, [state])

  const go = (hour: number, glide = true) => {
    if (scene.current) scene.current.setHour(hour, { glide: glide && !prefersStill() })
    if (!scene.current || prefersStill()) show(hour)
  }
  const visit = (leg: Leg | null) => {
    touched.current = true
    setVisiting(leg ? leg.job!.id : null)
    scene.current?.focus(leg ? leg.place : null)
    if (leg) {
      setPlaying(false)
      go(leg.from + (leg.to - leg.from) * 0.45)
    }
  }
  const next = () => {
    touched.current = true
    visit(null)
    const to: Mode = mode === 'planned' ? 'setback' : mode === 'setback' ? 'replanned' : 'planned'
    setMode(to)
    setPlaying(to === 'replanned')
    go(to === 'planned' ? SCALE.from : SETBACK.knownAt)
  }
  const play = () => {
    touched.current = true
    if (!playing) {
      visit(null)
      if (!scene.current) return
      if (Number(range.current!.value) >= DAY.close - 0.05) go(SCALE.from, false)
    }
    setPlaying(!playing)
  }

  const visited = visiting ? day.flat().find((leg) => leg.job?.id === visiting) : undefined
  const said = visited
    ? {
        text: `${PLACES[visited.place].name}: ${visited.job!.name.toLowerCase()}, ${clock(visited.from)} to ${clock(visited.to)}.`,
        action: 'Back to the town',
      }
    : SAYS[mode]

  const legs = useMemo(
    () => day.flatMap((list, crew) => list.map((leg) => ({ leg, crew }))).filter(({ leg }) => leg.kind !== 'wait'),
    [day],
  )

  return (
    <>
      <div className="town" ref={town} data-state={state}>
        <canvas ref={canvas} aria-hidden="true" />
        <Fallback name="day" state={state} />
        <div className="pins" aria-hidden="true">
          {Object.values(PLACES).map((p) => (
            <span
              key={p.id}
              className="pin"
              data-state="off"
              ref={(el) => {
                if (el) pins.current.set(p.id, el)
                else pins.current.delete(p.id)
              }}
            >
              <i />
              {p.name}
            </span>
          ))}
        </div>
      </div>

      <div className="board" ref={card} data-mode={mode} style={{ '--now': 0 } as CSSProperties}>
        <div className="board-side">
          <div className="board-time">
            <button type="button" className="round" onClick={play} disabled={state === 'none'} aria-label={playing ? 'Pause the day' : 'Play the day'}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                {playing ? <path d="M5 3.5h3.6v13H5zM11.4 3.5H15v13h-3.6z" /> : <path d="M5.5 3.2 16.5 10l-11 6.8z" />}
              </svg>
            </button>
            <span ref={time}>6:00 AM</span>
          </div>
          <p aria-live="polite">{said.text}</p>
          <button type="button" className="button" onClick={visited ? () => visit(null) : next}>
            {said.action}
          </button>
        </div>

        <div className="lanes">
          <div className="lanes-hours" aria-hidden="true">
            {HOURS.map((h) => (
              <span key={h} style={{ '--at': at(h) } as CSSProperties}>
                {h === 12 ? 'Noon' : h % 12}
              </span>
            ))}
          </div>
          <input
            ref={range}
            className="lanes-range"
            type="range"
            min={SCALE.from}
            max={SCALE.to}
            step={1 / 60}
            defaultValue={SCALE.from}
            aria-label="Time of day"
            aria-valuetext="6:00 AM"
            onKeyDown={(e) => {
              const step = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25, PageUp: 1, PageDown: -1 }[e.key]
              if (!step) return
              e.preventDefault()
              touched.current = true
              setPlaying(false)
              const to = Math.min(SCALE.to, Math.max(SCALE.from, Math.round((Number(e.currentTarget.value) + step) * 4) / 4))
              show(to)
              go(to, false)
            }}
            onChange={(e) => {
              touched.current = true
              setPlaying(false)
              const hour = Number(e.target.value)
              show(hour)
              go(hour, false)
            }}
          />
          <div className="lanes-body">
            {CREW.map((color, i) => (
              <span key={color} className="lane-name" style={{ '--lane': i, '--crew': color } as CSSProperties}>
                Crew {i + 1}
              </span>
            ))}
            <div className="lanes-jobs">
              {legs.map(({ leg, crew }, i) => {
                const place = {
                  '--lane': crew,
                  '--crew': CREW[crew],
                  '--from': at(leg.from),
                  '--long': at(leg.to) - at(leg.from),
                } as CSSProperties
                if (!leg.job) return <i key={`drive-${crew}-${i}`} className="drive" style={place} />
                const here = visiting === leg.job.id
                return (
                  <button
                    key={leg.job.id}
                    type="button"
                    className={leg.late ? 'job late' : 'job'}
                    style={place}
                    aria-pressed={here}
                    aria-label={`Crew ${crew + 1}. ${PLACES[leg.place].name}: ${leg.job.name}, ${clock(leg.from)} to ${clock(leg.to)}${leg.late ? ', late' : ''}`}
                    onClick={() => visit(here ? null : leg)}
                  >
                    <b>{PLACES[leg.place].name}</b> <span>{leg.job.name}</span>
                  </button>
                )
              })}
              <i className="playhead" />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
