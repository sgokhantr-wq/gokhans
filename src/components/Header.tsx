import { useEffect, useRef } from 'react'
import { dayClock } from '../clock.ts'
import { SITE } from '../content/site.ts'
import { url, type RouteId } from '../routes.ts'
import { Clock } from './Clock.tsx'

/** Takes on the colour of whichever section is passing under it, and on the demos page its hour too. */
export function Header({ route }: { route: RouteId }) {
  const bar = useRef<HTMLElement>(null)

  useEffect(() => {
    const line = 40
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting || !bar.current) continue
          const { ground = '', hour } = (target as HTMLElement).dataset
          bar.current.dataset.ground = ground
          if (hour) dayClock.show(target.id, Number(hour))
        }
      },
      { rootMargin: `-${line}px 0px -${Math.max(0, window.innerHeight - line - 1)}px 0px` },
    )
    document.querySelectorAll('[data-ground]:not(.bar)').forEach((s) => seen.observe(s))
    const scrolled = () => bar.current?.classList.toggle('scrolled', window.scrollY > 8)
    scrolled()
    window.addEventListener('scroll', scrolled, { passive: true })
    return () => {
      seen.disconnect()
      window.removeEventListener('scroll', scrolled)
    }
  }, [])

  const link = (id: RouteId, path: string, label: string) => (
    <a href={url(path)} aria-current={route === id ? 'page' : undefined}>
      {label}
    </a>
  )
  return (
    <header className="bar" ref={bar} data-ground={route === 'home' || route === 'demos' ? 'dawn' : 'paper'}>
      <a className="bar-name" href={url()}>
        {SITE.name}
      </a>
      <nav aria-label="Pages">
        {link('work', 'work/', 'Work')}
        {link('about', 'about/', 'About')}
        <a href={route === 'missing' ? url('#contact') : '#contact'}>Contact</a>
      </nav>
      {route === 'demos' && <Clock />}
    </header>
  )
}
