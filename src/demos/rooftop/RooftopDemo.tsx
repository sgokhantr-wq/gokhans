import { useCallback, useEffect, useRef, useState } from 'react'
import { Fallback } from '../../components/Fallback.tsx'
import { dayClock } from '../../clock.ts'
import { prefersStill, useScene } from '../../three/useScene.ts'
import { clock } from '../day/plan.ts'
import { FINISHED, STEPS } from './steps.ts'
import type { RoofScene } from './scene.ts'

/** The crew's messages on the left, the roof they are standing on to the right, and what the office sees. */
export function RooftopDemo() {
  const [done, setDone] = useState(0)
  const [photo, setPhoto] = useState('')
  const log = useRef<HTMLDivElement>(null)
  const phone = useRef<HTMLDivElement>(null)
  const finished = done === STEPS.length

  const mount = useCallback(async (canvas: HTMLCanvasElement): Promise<RoofScene> => {
    const { mountRoof } = await import('./scene.ts')
    const covered = () => {
      const [picture, front] = [canvas.getBoundingClientRect(), phone.current!.getBoundingClientRect()]
      return front.top < picture.top + picture.height / 2 ? Math.max(0, front.right - picture.left) : 0
    }
    return mountRoof(canvas, covered, prefersStill())
  }, [])
  const { canvas, scene, state } = useScene(mount)
  useEffect(() => scene.current?.go(done), [done, scene, state])
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: prefersStill() ? 'auto' : 'smooth' })
  }, [done])

  const tap = () => {
    if (finished) {
      setDone(0)
      setPhoto('')
      dayClock.tell('field', STEPS[0].hour)
      return
    }
    if (done === STEPS.length - 1) setPhoto(scene.current?.photo() ?? '')
    dayClock.tell('field', STEPS[done].hour)
    setDone(done + 1)
  }

  return (
    <div className="demo roof" data-state={state}>
      <div className="stage">
        <canvas ref={canvas} role="img" aria-label="The roof of a school, where a crew swaps an old air conditioner for a new one." />
        <Fallback name="field" state={state} />
      </div>

      <div className="phone" ref={phone}>
        <div className="phone-top">
          <span>{clock(done ? STEPS[done - 1].hour : STEPS[0].hour)}</span>
          <b>Jobs</b>
        </div>
        <div className="chat" ref={log} role="log" aria-label="Messages between the crew and the system">
          {STEPS.slice(0, done + 1).map((s, i) => (
            <div key={s.action} className="turn">
              <p className="from-system">{s.says}</p>
              {i < done &&
                (s.reply ? (
                  <p className="from-crew">{s.reply}</p>
                ) : photo ? (
                  <img className="from-crew" src={photo} alt="The new unit on the roof, just now." width="480" height="320" />
                ) : (
                  <p className="from-crew">Photo sent</p>
                ))}
            </div>
          ))}
          {finished && <p className="from-system">{FINISHED}</p>}
        </div>
        <button type="button" className="button" onClick={tap}>
          {finished ? 'Start over' : STEPS[done].action}
        </button>
      </div>

      <div className="office">
        <h3>What the office sees</h3>
        <ol>
          {STEPS.map((s, i) => (
            <li key={s.office} data-done={i < done}>
              <span>{i < done ? clock(s.hour) : ''}</span>
              {s.office}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
