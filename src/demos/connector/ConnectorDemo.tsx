import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Fallback } from '../../components/Fallback.tsx'
import { Stepper } from '../../components/Stepper.tsx'
import { prefersStill, useScene } from '../../three/useScene.ts'
import { CONNECTOR, countPieces, net } from './parts.ts'
import type { ConnectorScene } from './scene.ts'

/** The loose parts, front to back. Every other tag hangs below its part. */
const TAGS = [
  ['nut', 'Coupling nut'],
  ['ring', 'O-ring'],
  ['shell', 'Shell'],
  ['insert', 'Insert'],
  ['contacts', '37 contacts'],
  ['grommet', 'Grommet'],
  ['backshell', 'Backshell'],
]
const number = new Intl.NumberFormat('en-US')

export function ConnectorDemo() {
  const [quantity, setQuantity] = useState(40)
  const [pull, setPull] = useState(0)
  const tags = useRef(new Map<string, HTMLElement>())
  const frame = useRef<HTMLDivElement>(null)
  const touched = useRef(false)
  const lines = useMemo(() => net(CONNECTOR, quantity), [quantity])
  const orders = lines.filter((l) => !l.made && l.short > 0)

  const mount = useCallback(async (canvas: HTMLCanvasElement): Promise<ConnectorScene> => {
    const { mountConnector } = await import('./scene.ts')
    return mountConnector(canvas, tags.current, prefersStill())
  }, [])
  const { canvas, scene, state } = useScene(mount)

  useEffect(() => scene.current?.pull(pull), [pull, scene, state])
  useEffect(() => {
    scene.current?.missing(Object.fromEntries(lines.map((l) => [l.id, l.need ? l.short / l.need : 0])))
  }, [lines, scene, state])

  // Scrolling takes it apart, until the visitor takes over. With reduced motion it's either whole or apart.
  useEffect(() => {
    const still = prefersStill()
    const follow = () => {
      const part = frame.current?.closest('section')
      if (touched.current || !frame.current || !part) return
      const view = window.innerHeight
      const box = frame.current.getBoundingClientRect()
      // Wide screens pin the picture and scroll the parts list over it. Phones scroll the picture itself.
      const way = window.innerWidth >= 960 ? (-part.getBoundingClientRect().top / view - 0.08) / 0.72 : (0.95 - (box.top + box.height / 2) / view) / 0.4
      setPull(still ? Number(way > 0.5) : Math.round(Math.min(1, Math.max(0, way)) * 100) / 100)
    }
    follow()
    window.addEventListener('scroll', follow, { passive: true })
    return () => window.removeEventListener('scroll', follow)
  }, [])

  return (
    <div className="demo connector" data-state={state}>
      <div className="stage" ref={frame}>
        <canvas ref={canvas} role="img" aria-label="A round electrical connector, taken apart into its seven kinds of parts." />
        <Fallback name="build" state={state} />
        <div className="tags" aria-hidden="true">
          {TAGS.map(([id, name]) => {
            const short = lines.find((l) => l.id === id)!.short
            return (
              <span
                key={id}
                className={short ? 'tag-part short' : 'tag-part'}
                ref={(el) => {
                  if (el) tags.current.set(id, el)
                  else tags.current.delete(id)
                }}
              >
                {name}
              </span>
            )
          })}
        </div>
      </div>
      <div className="bill">
        <div className="bill-top">
          <Stepper label="Build" value={quantity} min={10} max={90} step={10} onChange={setQuantity} />
          <p aria-live="polite">
            {orders.length
              ? `${countPieces(CONNECTOR)} pieces each. ${orders.length === 1 ? 'One part runs' : `${orders.length} parts run`} short.`
              : `${countPieces(CONNECTOR)} pieces each. Everything is on the shelf.`}
          </p>
        </div>
        <label className="pull">
          <span>Pull apart</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={pull}
            onChange={(e) => {
              touched.current = true
              setPull(Number(e.target.value))
            }}
            style={{ '--at': pull } as CSSProperties}
          />
        </label>
        <table>
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">Need</th>
              <th scope="col">Stock</th>
              <th scope="col">Missing</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr
                key={l.id}
                data-made={l.made}
                data-short={!l.made && l.short > 0}
                onPointerEnter={() => scene.current?.point(l.id)}
                onPointerLeave={() => scene.current?.point(null)}
              >
                <th scope="row" style={{ '--depth': l.depth } as CSSProperties}>
                  {l.name}
                </th>
                <td>{number.format(l.need)}</td>
                <td>{number.format(l.stock)}</td>
                <td>{l.short ? `${l.made ? 'make' : 'order'} ${number.format(l.short)}` : '0'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
