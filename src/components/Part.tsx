import type { ReactNode } from 'react'
import { clock } from '../demos/day/plan.ts'

interface Props {
  id: string
  ground: string
  hour: number
  title: string
  words: ReactNode
  /** What the demo stands for in real life. */
  real: ReactNode
  children: ReactNode
}

/** One stop in the day: the hour, the question that comes up then, and a working answer. */
export function Part({ id, ground, hour, title, words, real, children }: Props) {
  return (
    <section className={`part ${id}`} id={id} data-ground={ground} data-hour={hour}>
      <div className="part-words">
        <h2>
          <time dateTime={`${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`}>{clock(hour)}</time>
          <span>{title}</span>
        </h2>
        <div className="part-text">{words}</div>
      </div>
      {children}
      <div className="real">{real}</div>
    </section>
  )
}
