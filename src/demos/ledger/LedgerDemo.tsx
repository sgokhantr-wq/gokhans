import { useCallback, useEffect, useMemo, useState } from 'react'
import { Fallback } from '../../components/Fallback.tsx'
import { Stepper } from '../../components/Stepper.tsx'
import { prefersStill, useScene } from '../../three/useScene.ts'
import { corrected, newDeal, next, ORDERED, overbilled, papersOf, says } from './ledger.ts'
import type { LedgerScene } from './scene.ts'

/** Order, receipt, bill, payment. Each one stands on its own copy in the books. */
export function LedgerDemo() {
  const [deal, setDeal] = useState(() => newDeal())
  const [turned, setTurned] = useState(false)
  const papers = useMemo(() => papersOf(deal), [deal])
  const wrong = overbilled(deal)

  const mount = useCallback(async (canvas: HTMLCanvasElement): Promise<LedgerScene> => {
    const [{ mountLedger }] = await Promise.all([
      import('./scene.ts'),
      document.fonts.load('640 40px "Schibsted Grotesk Variable"', 'Order 12'),
    ])
    return mountLedger(canvas, prefersStill())
  }, [])
  const { canvas, scene, state } = useScene(mount)
  useEffect(() => scene.current?.show(papers, turned), [papers, turned, scene, state])

  const action = ['The truck comes', 'The bill comes', wrong ? 'Get the bill corrected' : 'Pay it', 'Start over'][deal.papers - 1]
  const go = () => setDeal(deal.papers === 4 ? newDeal(deal.arrived) : wrong ? corrected(deal) : next(deal))

  return (
    <div className="demo ledger" data-state={state}>
      <div className="stage">
        <canvas ref={canvas} role="img" aria-label="Four papers standing on a mirror: order, receipt, bill and payment. Each one’s reflection is its copy in QuickBooks Online." />
        <Fallback name="pay" state={state} />
        <p className="above" aria-hidden="true">
          {turned ? 'QuickBooks Online' : 'The ERP'}
        </p>
        <p className="below" aria-hidden="true">
          {turned ? 'The ERP' : 'QuickBooks Online'}
        </p>
      </div>
      <div className="till">
        <p className="says" aria-live="polite" data-wrong={wrong > 0}>
          {says(deal)}
        </p>
        <div className="buttons">
          {deal.papers === 1 && (
            <Stepper label="It brings" value={deal.arrived} min={6} max={ORDERED} onChange={(arrived) => setDeal({ ...deal, arrived })} />
          )}
          <button type="button" className="button" onClick={go}>
            {action}
          </button>
          <button type="button" className="plain" aria-pressed={turned} onClick={() => setTurned(!turned)}>
            {turned ? 'Turn it back' : 'Turn it over'}
          </button>
        </div>
      </div>
    </div>
  )
}
