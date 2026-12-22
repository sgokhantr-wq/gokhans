import { useEffect, useRef } from 'react'
import { dayClock } from '../clock.ts'
import { clock } from '../demos/day/plan.ts'

/** A small clock that shows what time it is on the page, not on the wall. */
export function Clock() {
  const hand = useRef<SVGLineElement>(null)
  const minute = useRef<SVGLineElement>(null)
  const text = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let shown = dayClock.get()
    let goal = shown
    let frame = 0
    const draw = () => {
      // Short jumps follow at once, long ones sweep round.
      shown += (goal - shown) * (Math.abs(goal - shown) < 0.08 ? 1 : 0.14)
      hand.current?.setAttribute('transform', `rotate(${((shown % 12) * 30).toFixed(1)} 12 12)`)
      minute.current?.setAttribute('transform', `rotate(${((shown % 1) * 360).toFixed(1)} 12 12)`)
      if (text.current) text.current.textContent = clock(Math.round(goal * 12) / 12)
      frame = goal === shown ? 0 : requestAnimationFrame(draw)
    }
    const stop = dayClock.listen(() => {
      goal = dayClock.get()
      if (!frame) frame = requestAnimationFrame(draw)
    })
    return () => {
      stop()
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <span className="clock" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10.75" />
        <line ref={hand} x1="12" y1="12" x2="12" y2="7.4" transform="rotate(180 12 12)" />
        <line ref={minute} x1="12" y1="12" x2="12" y2="4.6" />
      </svg>
      <span ref={text}>6:00 AM</span>
    </span>
  )
}
