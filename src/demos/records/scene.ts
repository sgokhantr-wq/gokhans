/** 720 records seated like an audience. Ask something, and the ones that know the answer stand up. */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  LineSegments,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Sphere,
  Vector3,
} from 'three'
import { CREW } from '../../palette.ts'
import { clamp01, glowTexture, mix, painted, pinLabel, seeded, smooth } from '../../three/kit.ts'
import { createPicker } from '../../three/pick.ts'
import { createStage, dragToLook } from '../../three/stage.ts'
import { RECORDS, date, type Kind } from './records.ts'

export interface AudienceScene {
  /** The ids of the records that know, or null to let everybody sit down. */
  ask: (found: number[] | null) => void
  dispose: () => void
}

const KINDS: Record<Kind, string> = { visit: CREW[0], hours: CREW[1], part: CREW[2], photo: CREW[3] }
const NIGHT = '#0e1833'
const N = RECORDS.length
/** Seconds for the question to travel from the first row to the last. */
export const READING = 1.25

export function mountAudience(canvas: HTMLCanvasElement, tip: HTMLElement, still: boolean): AudienceScene {
  let size = { w: 1, h: 1 }
  let asked = -1
  let clock = 0
  let pointed = -1

  const stage = createStage({ canvas, transparent: true, resize, frame })
  const { scene, camera } = stage
  const look = dragToLook(canvas, stage.wake, { yaw: 0.32, up: 0.12, down: 0.12 })
  const night = new Color(NIGHT)

  /* The cards */
  const face = painted(192, 136, (c) => {
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 192, 136)
    c.fillStyle = 'rgba(0,0,0,.42)'
    c.fillRect(18, 22, 84, 18)
    c.fillStyle = 'rgba(0,0,0,.24)'
    c.fillRect(18, 62, 156, 12)
    c.fillRect(18, 90, 120, 12)
  })
  const cards = new InstancedMesh(new BoxGeometry(0.62, 0.44, 0.05).translate(0, 0.22, 0), new MeshBasicMaterial({ map: face }), N)
  cards.boundingSphere = new Sphere(new Vector3(0, 6, -18), 60)
  cards.frustumCulled = false
  const glow = new InstancedMesh(
    new PlaneGeometry(2.7, 2.5).translate(0, 0.25, -0.12),
    new MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: AdditiveBlending }),
    N,
  )
  glow.frustumCulled = false
  scene.add(cards, glow)

  const rnd = seeded(9)
  const seat = Array.from({ length: N }, () => new Vector3())
  const facing = Array.from({ length: N }, () => new Quaternion())
  const far = new Float32Array(N)
  const phase = Float32Array.from({ length: N }, () => rnd() * 6.283)
  const knows = new Uint8Array(N)
  const up = new Float32Array(N)
  const kind = RECORDS.map((r) => new Color(KINDS[r.kind]))

  /**
   * Seats everybody in curved rows, the newest day in front. Every row runs from one edge of the picture to
   * the other, so nobody can stand up where the visitor cannot see it.
   */
  function seatAll() {
    const { fov, back, step, rise } = shot()
    const edge = Math.tan((fov * Math.PI) / 360) * (size.w / size.h) * 0.94
    const half = (r: number) => Math.atan(edge) + Math.asin(Math.min(1, (edge * back) / (r * Math.hypot(1, edge))))
    const rows: { r: number; seats: number }[] = []
    let sum = 0
    for (let r = 8.6; sum < N; r += step) {
      const seats = Math.floor((2 * half(r) * r) / 0.8)
      rows.push({ r, seats })
      sum += seats
    }
    // Share out the empty seats, so every row is full.
    for (let i = 0; sum > N; i++, sum--) rows[rows.length - 1 - (i % Math.min(rows.length, 8))].seats--
    let place = 0
    rows.forEach(({ r, seats }, row) => {
      for (let k = 0; k < seats; k++) {
        const id = N - 1 - place++
        const a = (k / (seats - 1) - 0.5) * 2 * half(r)
        seat[id].set(Math.sin(a) * r, row * rise, -Math.cos(a) * r)
        facing[id].setFromAxisAngle(new Vector3(0, 1, 0), -a)
        far[id] = row / rows.length + Math.abs(a) * 0.12
      }
    })
  }

  /** How the camera stands for this shape of picture: 0 for a phone, 1 for a wide screen. */
  function shot() {
    const aspect = size.w / size.h
    const wide = smooth(1.2, 3.4, aspect)
    return { fov: mix(50, 34, wide), back: mix(6.5, 5, wide), high: mix(5.6, 4.9, wide), at: mix(3.9, 2.7, wide), step: mix(0.9, 1.12, wide), rise: mix(0.4, 0.47, wide) }
  }

  function resize(w: number, h: number) {
    const [before, now] = [size.w / size.h, w / h]
    size = { w, h }
    if (Math.abs(before / now - 1) < 0.01) return
    seatAll()
    weave()
  }

  /* Threads of light from the ones that know to the answer */
  const threads = new LineSegments(
    new BufferGeometry(),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute vec3 color; attribute float aWay; attribute float aFrom;
        varying vec3 vColor; varying float vWay; varying float vFrom;
        void main() { vColor = color; vWay = aWay; vFrom = aFrom; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime; varying vec3 vColor; varying float vWay; varying float vFrom;
        void main() {
          float t = uTime - vFrom;
          float drawn = smoothstep(vWay - 0.02, vWay + 0.02, t * 1.5);
          float spark = exp(-pow((fract(t * 0.42) - vWay) * 9.0, 2.0)) * step(0.7, t);
          gl_FragColor = vec4(vColor * (0.42 + 1.1 * spark), drawn * (0.75 - 0.45 * vWay));
          #include <colorspace_fragment>
        }`,
    }),
  )
  threads.frustumCulled = false
  scene.add(threads)

  const lifted = (id: number) => 0.5 + seat[id].y * 0.03
  function weave() {
    const ids = [...knows.keys()].filter((i) => knows[i])
    const [position, color, way, from]: number[][] = [[], [], [], []]
    const STEPS = 28
    // Just above the answer: the middle of the picture's lower edge.
    aim()
    const end = new Vector3(0, -0.9, 0.93).unproject(camera)
    for (const id of ids) {
      const start = seat[id].clone().setY(seat[id].y + lifted(id))
      const bend = start.clone().lerp(end, 0.55).setY(start.y + 0.9)
      const at = (t: number) => new Vector3().addScaledVector(start, (1 - t) ** 2).addScaledVector(bend, 2 * t * (1 - t)).addScaledVector(end, t * t)
      for (let k = 0; k < STEPS; k++) {
        for (const t of [k / STEPS, (k + 1) / STEPS]) {
          position.push(...at(t).toArray())
          color.push(...kind[id].toArray())
          way.push(t)
          from.push(far[id] * READING + 0.35)
        }
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
    g.setAttribute('color', new BufferAttribute(new Float32Array(color), 3))
    g.setAttribute('aWay', new BufferAttribute(new Float32Array(way), 1))
    g.setAttribute('aFrom', new BufferAttribute(new Float32Array(from), 1))
    threads.geometry.dispose()
    threads.geometry = g
  }

  const picker = createPicker(
    canvas,
    camera,
    () => [cards],
    (hit, x, y, instance) => {
      pointed = hit && instance !== undefined ? instance : -1
      tip.hidden = pointed < 0
      if (pointed >= 0) {
        const r = RECORDS[pointed]
        tip.textContent = `${date(r.day)}, ${r.place}: ${r.text}`
        pinLabel(tip, x, y - 16, size, 1)
      }
      stage.wake()
    },
  )

  const m = new Matrix4()
  const p = new Vector3()
  const s = new Vector3()
  const c = new Color()

  function frame(dt: number, now: number): boolean {
    let moving = look.step(dt)
    clock += dt
    const since = asked < 0 ? 0 : still ? 99 : clock - asked
    for (let i = 0; i < N; i++) {
      const local = since - far[i] * READING
      const heard = asked >= 0 && local > 0
      const goal = heard && knows[i] && local > 0.18 ? 1 : 0
      up[i] += (goal - up[i]) * (still ? 1 : 1 - Math.exp(-dt * 7))
      const flash = heard ? Math.exp(-local * 5) : 0
      const sway = still ? 0 : Math.sin(now * 0.0011 + phase[i]) * 0.045
      const calm = mix(0.36 + sway, 0.13 + sway * 0.4, asked >= 0 ? smooth(0, 0.5, local) : 0)
      let bright = Math.max(calm + flash * 0.5, up[i])
      if (i === pointed) bright = 1
      const lift = up[i] + (i === pointed ? 0.25 : 0)
      const grow = 1 + lift * 0.55
      p.copy(seat[i])
      p.y += lift * lifted(i)
      cards.setMatrixAt(i, m.compose(p, facing[i], s.setScalar(grow)))
      // Rows fade into the dark towards the back.
      const depth = 1 - 0.45 * clamp01((seat[i].z + 9) / -26) * (1 - lift)
      cards.setColorAt(i, c.copy(night).lerp(kind[i], clamp01(bright * depth)))
      glow.setMatrixAt(i, m.compose(p, facing[i], s.setScalar(up[i] > 0.01 ? 1 : 0)))
      glow.setColorAt(i, c.copy(kind[i]).multiplyScalar(up[i] * 0.5))
    }
    cards.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true
    cards.instanceColor!.needsUpdate = glow.instanceColor!.needsUpdate = true
    threads.material.uniforms.uTime.value = since
    threads.visible = asked >= 0

    aim()
    if (!still) moving = true
    return moving
  }

  function aim() {
    const { fov, back, high, at } = shot()
    camera.aspect = size.w / size.h
    camera.fov = fov
    camera.position.set(Math.sin(look.yaw) * back, high + look.pitch * 14, Math.cos(look.yaw) * back)
    camera.lookAt(0, at, -11)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  return {
    ask(found) {
      knows.fill(0)
      found?.forEach((id) => (knows[id] = 1))
      asked = found ? clock : -1
      weave()
      stage.wake()
    },
    dispose() {
      picker.dispose()
      look.dispose()
      stage.dispose()
    },
  }
}
