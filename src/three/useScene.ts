import { useEffect, useRef, useState, type RefObject } from 'react'

export type SceneState = 'waiting' | 'live' | 'none'

/** True when this browser can draw 3D at all. */
function canDraw3D(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

export const prefersStill = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Loads a 3D scene once its canvas comes near the screen, and puts it away with the component.
 * `mount` must keep the same identity between renders.
 */
export function useScene<T extends { dispose: () => void }>(
  mount: (canvas: HTMLCanvasElement) => Promise<T>,
): { canvas: RefObject<HTMLCanvasElement | null>; scene: RefObject<T | null>; state: SceneState } {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<T>(null)
  const [state, setState] = useState<SceneState>('waiting')

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    let gone = false
    const start = async () => {
      if (!canDraw3D()) return setState('none')
      try {
        const made = await mount(el)
        if (gone) return made.dispose()
        scene.current = made
        el.dataset.live = ''
        setState('live')
      } catch (error) {
        console.error(error)
        setState('none')
      }
    }
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        void start()
      },
      { rootMargin: '900px' },
    )
    near.observe(el)
    return () => {
      gone = true
      near.disconnect()
      scene.current?.dispose()
      scene.current = null
    }
  }, [mount])

  return { canvas, scene, state }
}
