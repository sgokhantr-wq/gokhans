import { useCallback, useEffect, useRef, useState } from 'react'
import { Fallback } from '../../components/Fallback.tsx'
import { prefersStill, useScene } from '../../three/useScene.ts'
import { PLANNED, daylight, timetable } from './plan.ts'
import type { DayScene } from './scene.ts'

/**
 * The town without its schedule: a working day goes by behind the headline, and a button stops it.
 * `above` and `below` are selectors for what covers the top and the bottom of the picture.
 */
export function Backdrop({ above, below }: { above: string; below: string }) {
  const town = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)

  const mount = useCallback(
    async (canvas: HTMLCanvasElement): Promise<DayScene> => {
      const { mountDay } = await import('./scene.ts')
      return mountDay({
        canvas,
        pins: new Map(),
        day: timetable(PLANNED),
        clear: () => {
          const edge = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
          const y = canvas.getBoundingClientRect().top
          return [edge(above).bottom - y, edge(below).top - y]
        },
        on: {
          hour: (hour) => town.current?.style.setProperty('--light', daylight(hour).toFixed(2)),
          ready: () => town.current?.classList.add('ready'),
        },
      })
    },
    [above, below],
  )
  const { canvas, scene, state } = useScene(mount)
  useEffect(() => scene.current?.setPlaying(playing), [playing, scene, state])
  useEffect(() => {
    if (state === 'live' && !prefersStill()) setPlaying(true)
  }, [state])

  return (
    <>
      <div className="town" ref={town} data-state={state}>
        <canvas ref={canvas} aria-hidden="true" />
        <Fallback name="day" state={state} />
      </div>
      {state === 'live' && (
        <button type="button" className="round town-play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the picture' : 'Play the picture'}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            {playing ? <path d="M5 3.5h3.6v13H5zM11.4 3.5H15v13h-3.6z" /> : <path d="M5.5 3.2 16.5 10l-11 6.8z" />}
          </svg>
        </button>
      )}
    </>
  )
}
