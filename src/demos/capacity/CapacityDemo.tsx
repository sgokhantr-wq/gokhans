import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Fallback } from '../../components/Fallback.tsx'
import { prefersStill, useScene } from '../../three/useScene.ts'
import { Stepper } from '../../components/Stepper.tsx'
import { DAYS, HOURS_PER_CREW, RUSH_LIMIT, TASKS, asPromised, level, load, overdays, rushJob, type Plan } from './plan.ts'
import type { Stacks } from './scene.ts'

const START = { tasks: TASKS, plan: asPromised(TASKS), crews: 4 }

/** Answers the question in the headline with the numbers on the floor. */
function answer(plan: Plan, tasks: typeof TASKS, capacity: number): { yes: boolean; text: string } {
  const hours = load(tasks, plan)
  const over = overdays(hours, capacity)
  if (!over.length) {
    const free = capacity * DAYS.length - hours.reduce((a, b) => a + b)
    return { yes: true, text: `Yes. Every day fits, every date is kept, and ${free} hours are still free.` }
  }
  const { short } = level(tasks, capacity)
  if (short > 0) {
    return { yes: false, text: `No. Even with the work moved around, ${short} hours have nobody to do them. Add a crew, or move a date.` }
  }
  const worst = over.reduce((a, b) => (b.over > a.over ? b : a))
  const days = over.length === 1 ? 'One day is' : `${over.length} days are`
  return { yes: false, text: `Not like this. ${days} too full, and ${worst.day > 4 ? 'next ' : ''}${DAYS[worst.day]} is ${worst.over} hours over.` }
}

export function CapacityDemo() {
  const [{ tasks, plan, crews }, set] = useState(START)
  const days = useRef<HTMLElement[]>([])
  const over = useRef<HTMLElement[]>([])
  const glass = useRef<HTMLSpanElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const capacity = crews * HOURS_PER_CREW
  const hours = useMemo(() => load(tasks, plan), [tasks, plan])
  const said = answer(plan, tasks, capacity)
  const rushes = tasks.length - TASKS.length

  const mount = useCallback(async (canvas: HTMLCanvasElement): Promise<Stacks> => {
    const { mountStacks } = await import('./scene.ts')
    return mountStacks(canvas, { days: days.current, over: over.current, glass: glass.current!, tip: tip.current! }, prefersStill())
  }, [])
  const { canvas, scene, state } = useScene(mount)
  useEffect(() => scene.current?.show(tasks, plan, capacity), [tasks, plan, capacity, scene, state])

  return (
    <div className="demo stacks" data-state={state}>
      <div className="stage">
        <canvas ref={canvas} role="img" aria-label="Two weeks of jobs stacked by day under a glass sheet that marks the hours the crews have." />
        <Fallback name="plan" state={state} />
        <div className="tags" aria-hidden="true">
          {DAYS.map((name, i) => (
            <span key={i} className="tag-day" ref={(el) => void (el && (days.current[i] = el))}>
              {name.slice(0, 3)}
            </span>
          ))}
          {DAYS.map((_, i) => (
            <b key={i} className="tag-over" hidden={hours[i] <= capacity} ref={(el) => void (el && (over.current[i] = el))}>
              {hours[i] > capacity && `+${hours[i] - capacity} h`}
            </b>
          ))}
          <span className="tag-glass" ref={glass}>
            {capacity} hours a day
          </span>
        </div>
        <div className="tip" ref={tip} hidden />
      </div>
      <div className="controls">
        <p className="says" aria-live="polite" data-yes={said.yes}>
          {said.text}
        </p>
        <div className="buttons">
          <button
            type="button"
            className="button"
            disabled={rushes >= RUSH_LIMIT}
            onClick={() =>
              set((s) => {
                const job = rushJob(s.tasks.length - TASKS.length)
                return { ...s, tasks: [...s.tasks, job], plan: { ...s.plan, [job.id]: job.due } }
              })
            }
          >
            Add a rush job
          </button>
          <button type="button" className="button" onClick={() => set((s) => ({ ...s, plan: level(s.tasks, s.crews * HOURS_PER_CREW).plan }))}>
            Level the plan
          </button>
          <Stepper label="Crews" value={crews} min={3} max={7} onChange={(n) => set((s) => ({ ...s, crews: n }))} />
          <button type="button" className="plain" onClick={() => set(START)} disabled={rushes === 0 && crews === 4 && plan === START.plan}>
            Start over
          </button>
        </div>
      </div>
    </div>
  )
}
