/**
 * The engine room shared by every 3D scene on the site.
 * A stage draws only while its canvas is on screen and something in it is moving, and it lowers its own
 * resolution when a device cannot keep up.
 */
import { NoToneMapping, PCFSoftShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three'

export interface StageOptions {
  canvas: HTMLCanvasElement
  /** Let the page's own background show through. */
  transparent?: boolean
  shadows?: boolean
  /** Smooth edges while drawing straight to the screen. Off when a lens does it. */
  antialias?: boolean
  /** Highest pixel density worth rendering at. */
  density?: number
  /** Runs once per frame. Return true while something is still moving. */
  frame: (dt: number, now: number) => boolean
  resize?: (width: number, height: number, density: number) => void
  /** Draws the picture. Leave out for a plain render. */
  draw?: () => void
}

export interface Stage {
  renderer: WebGLRenderer
  scene: Scene
  camera: PerspectiveCamera
  /** Ask for a new picture. */
  wake: () => void
  dispose: () => void
}

/** Set while the site takes its own pictures: fixed sharpness, no adapting. */
const still = () => document.documentElement.dataset.still

export function createStage(o: StageOptions): Stage {
  const { canvas } = o
  const renderer = new WebGLRenderer({
    canvas,
    alpha: !!o.transparent,
    antialias: o.antialias ?? true,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = NoToneMapping
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  renderer.shadowMap.enabled = !!o.shadows
  renderer.shadowMap.type = PCFSoftShadowMap

  const scene = new Scene()
  const camera = new PerspectiveCamera(35, 1, 0.5, 600)

  let density = Number(still()) || Math.min(window.devicePixelRatio || 1, o.density ?? 2)
  let frameId = 0
  let last = 0
  let visible = false
  let lost = false
  let slow = 0

  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h || !visible) return
    renderer.setPixelRatio(density)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    o.resize?.(w, h, density)
    camera.updateProjectionMatrix()
    wake()
  }

  const tick = (now: number) => {
    frameId = 0
    const gap = last ? now - last : 16
    last = now
    const moving = o.frame(Math.min(gap / 1000, 0.05), now)
    if (o.draw) o.draw()
    else renderer.render(scene, camera)
    if (moving) {
      // Several slow frames in a row: give up some sharpness to keep the motion smooth.
      slow = gap > 27 && gap < 250 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 14 && density > 0.8 && !still()) {
        density = Math.max(0.8, density * 0.8)
        slow = 0
        fit()
      }
      wake()
    } else {
      last = 0
    }
  }

  function wake() {
    if (visible && !lost && !frameId) frameId = requestAnimationFrame(tick)
  }

  const seen = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      if (visible) fit()
      else {
        cancelAnimationFrame(frameId)
        frameId = 0
        last = 0
        // Give the memory of a picture nobody sees back to the device.
        renderer.setSize(2, 2, false)
      }
    },
    { rootMargin: '80px' },
  )
  const sized = new ResizeObserver(fit)
  const onLost = (e: Event) => {
    e.preventDefault()
    lost = true
  }
  const onBack = () => {
    lost = false
    wake()
  }
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onBack)
  seen.observe(canvas)
  sized.observe(canvas)

  return {
    renderer,
    scene,
    camera,
    wake,
    dispose() {
      cancelAnimationFrame(frameId)
      seen.disconnect()
      sized.disconnect()
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onBack)
      scene.traverse((thing) => {
        const mesh = thing as { geometry?: { dispose(): void }; material?: unknown }
        mesh.geometry?.dispose()
        for (const m of [mesh.material].flat() as ({ map?: { dispose(): void } | null; dispose(): void } | undefined)[]) {
          m?.map?.dispose()
          m?.dispose()
        }
      })
      renderer.dispose()
    },
  }
}

export interface Look {
  /** Current turn, in radians, eased towards where the visitor dragged. */
  yaw: number
  pitch: number
  /** Advances the easing. Returns true while still moving. */
  step: (dt: number) => boolean
  dispose: () => void
}

/** Turns a scene by dragging it. Vertical swipes still scroll the page on touch screens. */
export function dragToLook(
  canvas: HTMLCanvasElement,
  wake: () => void,
  limit: { yaw: number; up: number; down: number },
): Look {
  let toYaw = 0
  let toPitch = 0
  let from: { x: number; y: number; yaw: number; pitch: number } | null = null
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
  canvas.style.touchAction = 'pan-y'
  canvas.style.cursor = 'grab'

  const down = (e: PointerEvent) => {
    if (e.button) return
    from = { x: e.clientX, y: e.clientY, yaw: toYaw, pitch: toPitch }
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
  }
  const move = (e: PointerEvent) => {
    if (!from) return
    const size = Math.max(320, canvas.clientWidth)
    toYaw = clamp(from.yaw - ((e.clientX - from.x) / size) * 2.6, -limit.yaw, limit.yaw)
    if (e.pointerType !== 'touch') {
      toPitch = clamp(from.pitch + ((e.clientY - from.y) / size) * 1.6, -limit.down, limit.up)
    }
    wake()
  }
  const up = () => {
    from = null
    canvas.style.cursor = 'grab'
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)

  const look: Look = {
    yaw: 0,
    pitch: 0,
    step(dt) {
      const k = 1 - Math.exp(-dt * 9)
      look.yaw += (toYaw - look.yaw) * k
      look.pitch += (toPitch - look.pitch) * k
      return !!from || Math.abs(toYaw - look.yaw) + Math.abs(toPitch - look.pitch) > 0.0005
    },
    dispose() {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
    },
  }
  return look
}
