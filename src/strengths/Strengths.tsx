import { useCallback, useEffect, useRef, useState } from 'react'
import { Fallback } from '../components/Fallback.tsx'
import { PROBLEM, STRENGTHS } from '../content/strengths.ts'
import { prefersStill, useScene } from '../three/useScene.ts'
import type { Blocks } from './scene.ts'

const STEPS = [PROBLEM, ...STRENGTHS]
/** Where the words stand beside the picture and not under it: wide screens, and phones held sideways. As in home.css. */
const BESIDE = '(min-width: 60rem), (min-width: 40rem) and (max-height: 34rem)'

/** What I do well, beside one picture: the same blocks, in better and better order. */
export function Strengths() {
  const [step, setStep] = useState(0)
  const root = useRef<HTMLElement>(null)
  const labels = useRef<HTMLElement[][]>(STEPS.map(() => []))

  const mount = useCallback(async (canvas: HTMLCanvasElement): Promise<Blocks> => {
    const { mountBlocks } = await import('./scene.ts')
    const beside = window.matchMedia(BESIDE)
    return mountBlocks({
      canvas,
      labels: labels.current,
      still: prefersStill(),
      covered: () => {
        const words = root.current!.querySelector('.step')!.getBoundingClientRect()
        return beside.matches ? words.right - canvas.getBoundingClientRect().left : 0
      },
    })
  }, [])
  const { canvas, scene, state } = useScene(mount)
  useEffect(() => scene.current?.go(step), [step, scene, state])

  // The step being read is the last one whose top has passed the middle of the open part of the screen.
  useEffect(() => {
    const steps = [...root.current!.querySelectorAll<HTMLElement>('.step')]
    const beside = window.matchMedia(BESIDE)
    let frame = 0
    const read = () => {
      frame = 0
      const high = window.innerHeight
      const whole = root.current!.getBoundingClientRect()
      if (whole.bottom < 0 || whole.top > high) return
      const line = high * (beside.matches ? 0.56 : 0.74)
      const boxes = steps.map((s) => s.getBoundingClientRect())
      const now = Math.max(0, boxes.filter((b) => b.top < line).length - 1)
      setStep(now)
      scene.current?.turn(Math.min(1, Math.max(0, (line - boxes[now].top) / boxes[now].height)) * 2 - 1)
    }
    const ask = () => {
      frame ||= requestAnimationFrame(read)
    }
    ask()
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', ask)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', ask)
      window.removeEventListener('resize', ask)
    }
  }, [scene, state])

  return (
    <section className="strengths" ref={root} data-ground="steps" data-step={STEPS[step].id} data-state={state} aria-label="What I do well">
      <div className="blocks" aria-hidden="true">
        <canvas ref={canvas} />
        <div className="tags">
          {STEPS.map(({ id, labels: names }, s) =>
            names.map((name, i) => (
              <span key={id + name} className={`tag-${id}`} ref={(el) => void (el && (labels.current[s][i] = el))}>
                {name}
              </span>
            )),
          )}
        </div>
      </div>

      <div className="steps">
        <article className="step" id={PROBLEM.id}>
          <h2>{PROBLEM.title}</h2>
          {PROBLEM.text.map((t) => (
            <p key={t} className="step-text">
              {t}
            </p>
          ))}
          <Fallback name={PROBLEM.id} state={state} />
        </article>
        {STRENGTHS.map((s) => (
          <article key={s.id} className="step" id={s.id}>
            <h2>{s.name}</h2>
            <p className="step-text">{s.text}</p>
            <p className="proof">
              <b>{s.proof.big}</b> {s.proof.text}
            </p>
            <p>{s.also}</p>
            <p className="uses">
              <span>I work with</span> {s.uses}.
            </p>
            <Fallback name={s.id} state={state} />
          </article>
        ))}
      </div>
    </section>
  )
}
