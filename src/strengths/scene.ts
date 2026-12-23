/** Draws the 384 blocks and flies them from one arrangement to the next. */
import {
  Color,
  DirectionalLight,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  ShadowMaterial,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CREW } from '../palette.ts'
import { clamp01, mix, pinLabel, seeded, smooth } from '../three/kit.ts'
import { createStage } from '../three/stage.ts'
import { BELT, BLOCKS, FORMATIONS, SIZE, type Formation, type Tint } from './formations.ts'

export interface Blocks {
  /** Rebuild as arrangement number `step`. */
  go: (step: number) => void
  /** How far the reader is through the current step, -1 to 1. Turns the picture a little. */
  turn: (by: number) => void
  dispose: () => void
}

/** Seconds from one arrangement to the next. */
const PACE = 1.9
/** Share of that time each single block is in the air. */
const FLIGHT = 0.46
const NIGHT = FORMATIONS.findIndex((f) => f.id === 'growth')
const BELTS = FORMATIONS.findIndex((f) => f.id === 'workflow')

const tones: Record<string, Color> = {
  white: new Color('#e4e8ef'),
  ink: new Color('#1b2850'),
  wall: new Color('#e4e8ef'),
}
const tone = (t: Tint): Color => (typeof t === 'number' ? crew[t] : tones[t])
const crew = CREW.map((c) => new Color(c))

/** Slow start, slow end. */
const glide = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

export interface BlocksOptions {
  canvas: HTMLCanvasElement
  /** The labels of each arrangement, in the order of its spots. */
  labels: HTMLElement[][]
  still: boolean
  /** Width of the part of the picture that words cover, from the left, in pixels. 0 when they are below it. */
  covered: () => number
}

export function mountBlocks({ canvas, labels, still, covered }: BlocksOptions): Blocks {
  let p = 0
  let goal = 0
  let shown = -1
  let belt = 0
  let beltGoal = 0
  let yaw = 0
  let yawGoal = 0
  let size = { w: 1, h: 1, left: 0 }
  const spot = new Vector3()
  const center = new Vector3()

  const stage = createStage({
    canvas,
    transparent: true,
    shadows: true,
    resize: (w, h) => {
      size = { w, h, left: covered() }
      shown = -1
    },
    frame,
  })
  const { scene, camera } = stage
  const fine = window.matchMedia('(min-width: 900px) and (pointer: fine)').matches

  const sky = new HemisphereLight('#ffffff', '#c3d2e6', 2.3)
  const sun = new DirectionalLight('#fff4e2', 2.5)
  sun.position.set(-15, 26, 19)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(fine ? 4096 : 2048)
  sun.shadow.normalBias = 0.03
  sun.shadow.radius = 3.4
  Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 24, bottom: -20, near: 1, far: 90 })
  scene.add(sky, sun)
  const shade = new ShadowMaterial({ color: '#0d2350', opacity: 0.2 })
  const floor = new Mesh(new PlaneGeometry(160, 120).rotateX(-Math.PI / 2), shade)
  floor.receiveShadow = true
  scene.add(floor)

  /* One mesh, drawn 384 times. Each copy has its own colour and gives off its own light. */
  const shape = new RoundedBoxGeometry(SIZE, SIZE, SIZE, fine ? 3 : 2, 0.1)
  const glow = new InstancedBufferAttribute(new Float32Array(BLOCKS), 1)
  shape.setAttribute('aGlow', glow)
  const paint = new MeshLambertMaterial()
  paint.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;')
  }
  const blocks = new InstancedMesh(shape, paint, BLOCKS)
  blocks.castShadow = blocks.receiveShadow = true
  blocks.frustumCulled = false
  scene.add(blocks)

  /* Lower blocks land first, so everything is built from the ground up. */
  const random = seeded(11)
  const waits = FORMATIONS.map(({ slots }) => {
    const high = Math.max(...slots.map((s) => s.at[1]))
    return slots.map((s) => clamp01(0.62 * (s.at[1] / high) + 0.38 * random()))
  })

  const matrix = new Matrix4()
  const [from, to, at] = [new Vector3(), new Vector3(), new Vector3()]
  const [turnA, turnB] = [new Quaternion(), new Quaternion()]
  const scale = new Vector3()
  const color = new Color()

  /** Where a block is in an arrangement. The ones on the belt keep moving. */
  function where(f: Formation, i: number, out: Vector3): number {
    const s = f.slots[i]
    out.set(...s.at)
    if (!s.rides) return 1
    const along = (((s.at[0] + BELT / 2 + belt) % BELT) + BELT) % BELT
    out.x = along - BELT / 2
    return smooth(0, 0.7, along) * (1 - smooth(BELT - 0.7, BELT, along))
  }

  function place() {
    const seg = Math.min(FORMATIONS.length - 2, Math.floor(p))
    const f = p - seg
    const [A, B] = [FORMATIONS[seg], FORMATIONS[seg + 1]]
    const wait = waits[seg + 1]
    for (let i = 0; i < BLOCKS; i++) {
      const t = glide(clamp01((f - wait[i] * (1 - FLIGHT)) / FLIGHT))
      const sizeA = where(A, i, from)
      const sizeB = where(B, i, to)
      at.lerpVectors(from, to, t)
      const far = Math.hypot(to.x - from.x, to.z - from.z)
      at.y += Math.sin(Math.PI * t) * (1.1 + far * 0.16)
      turnA.set(...A.slots[i].turn)
      turnB.set(...B.slots[i].turn)
      const full = mix(sizeA, sizeB, t)
      scale.set(full, full * mix(A.slots[i].tall, B.slots[i].tall, t), full)
      blocks.setMatrixAt(i, matrix.compose(at, turnA.slerp(turnB, t), scale))
      blocks.setColorAt(i, color.copy(tone(A.slots[i].tint)).lerp(tone(B.slots[i].tint), t))
      glow.array[i] = mix(A.slots[i].glow, B.slots[i].glow, t) * 0.85
    }
    blocks.instanceMatrix.needsUpdate = true
    blocks.instanceColor!.needsUpdate = true
    glow.needsUpdate = true

    const night = clamp01(p - NIGHT + 1)
    sky.intensity = mix(2.3, 1.55, night)
    sky.groundColor.set('#c3d2e6').lerp(color.set('#1a2550'), night)
    sun.intensity = mix(2.5, 1.7, night)
    sun.color.set('#fff4e2').lerp(color.set('#b4c4ff'), night)
    shade.opacity = mix(0.2, 0.42, night)
    shade.color.set('#0d2350').lerp(color.set('#000410'), night)
  }

  function frameUp() {
    const seg = Math.min(FORMATIONS.length - 2, Math.floor(p))
    const f = glide(p - seg)
    const [A, B] = [FORMATIONS[seg].view, FORMATIONS[seg + 1].view]
    const of = (k: 'across' | 'high' | 'yaw' | 'pitch') => mix(A[k], B[k], f)
    // The picture fills whatever the words and the header leave free.
    const { w, h, left } = size
    const room = left ? { w: w - left - 56, h: h - 90, x: left / 2 + 4, y: 26 } : { w, h: h - 72, x: 0, y: 30 }
    camera.fov = 26
    const lens = 2 * Math.tan((camera.fov * Math.PI) / 360)
    const perPixel = Math.max(of('across') / room.w, of('high') / room.h)
    const far = (perPixel * size.h) / lens
    center.set(...A.center).lerp(spot.set(...B.center), f)
    const [y, pitch] = [of('yaw') + yaw, of('pitch')]
    camera.position.set(
      center.x + Math.sin(y) * Math.cos(pitch) * far,
      center.y + Math.sin(pitch) * far,
      center.z + Math.cos(y) * Math.cos(pitch) * far,
    )
    camera.lookAt(center)
    camera.setViewOffset(size.w, size.h, -room.x, -room.y, size.w, size.h)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  function label() {
    FORMATIONS.forEach(({ spots }, step) => {
      const here = 1 - smooth(0.06, 0.2, Math.abs(p - step))
      spots.forEach(({ at, rise, narrow }, i) => {
        const el = labels[step]?.[i]
        if (!el) return
        el.style.opacity = here.toFixed(2)
        if (!here) return
        spot.set(...(size.w - size.left < 640 && narrow ? narrow : at)).project(camera)
        pinLabel(el, (spot.x * 0.5 + 0.5) * size.w, (0.5 - spot.y * 0.5) * size.h, size, rise)
      })
    })
  }

  function frame(dt: number): boolean {
    let moving = false
    const gap = goal - p
    if (Math.abs(gap) > 0.0005) {
      const step = (dt / PACE) * Math.max(1, Math.abs(gap) * 1.7)
      p = still || Math.abs(gap) <= step ? goal : p + Math.sign(gap) * step
      moving = true
    }
    if (Math.abs(yawGoal - yaw) > 0.0004) {
      yaw += (yawGoal - yaw) * (still ? 1 : 1 - Math.exp(-dt * 5))
      moving = true
    }
    if (Math.abs(beltGoal - belt) > 0.004 && Math.abs(p - BELTS) < 1) {
      belt += (beltGoal - belt) * (still ? 1 : 1 - Math.exp(-dt * 2.2))
      moving = true
    }
    if (moving || shown !== p) place()
    shown = p
    frameUp()
    label()
    return moving
  }

  return {
    go(step) {
      goal = step
      stage.wake()
    },
    turn(by) {
      yawGoal = by * 0.2
      // The belt runs while the reader scrolls past it, and rests when they stop.
      beltGoal = by * 7
      stage.wake()
    },
    dispose() {
      stage.dispose()
    },
  }
}
