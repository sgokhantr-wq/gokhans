/** A rooftop unit swap, driven by one number: which step of the job the crew has reached. */
import {
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  SphereGeometry,
  Vector3,
} from 'three'
import { CREW } from '../../palette.ts'
import { Mold, clamp01, mix, seeded, smooth } from '../../three/kit.ts'
import { createStage, dragToLook } from '../../three/stage.ts'
import { person } from '../day/crew.ts'

export interface RoofScene {
  /** Plays the work up to a step, 0 to 5. */
  go: (step: number) => void
  /** A picture of the roof as it is now. */
  photo: () => string
  dispose: () => void
}

/** Seconds of work per step. */
const PACE = 2.7
const DECK = 0
const CURB = 0.42

interface Unit {
  root: Group
  fans: Group[]
}

function buildUnit(fresh: boolean, matte: MeshLambertMaterial): Unit {
  const root = new Group()
  const m = new Mold()
  const [body, panel, dark] = fresh ? ['#f3f6f8', '#dfe6ea', '#2a3950'] : ['#c9b793', '#b7a27a', '#4d4636']
  m.box(3.7, 0.14, 2.3, fresh ? '#8b96a1' : '#7d6d50')
  m.soft(3.6, 1.55, 2.2, 0.05, body, 0, 0.12, 0)
  // Panels, louvres and seams
  for (const x of [-1.17, 0, 1.17]) m.box(1.08, 1.3, 0.03, panel, x, 0.24, 1.1)
  for (let i = 0; i < 9; i++) m.box(0.86, 0.045, 0.05, dark, 1.17, 0.4 + i * 0.115, 1.115)
  for (let i = 0; i < 9; i++) m.box(0.05, 0.045, 1.5, dark, 1.8, 0.4 + i * 0.115, 0)
  m.box(0.07, 0.26, 0.05, dark, -0.78, 0.82, 1.13).box(0.07, 0.26, 0.05, dark, 0.4, 0.82, 1.13)
  if (fresh) m.box(1.08, 0.16, 0.035, CREW[0], -1.17, 1.28, 1.103).box(1.08, 0.16, 0.035, CREW[0], 0, 1.28, 1.103)
  else {
    // Years on a roof
    const rust: [number, number, number, number][] = [[-1.5, 0.26, 0.5, 0.2], [-0.35, 0.24, 0.7, 0.13], [0.75, 0.3, 0.24, 0.34], [-1.05, 1.0, 0.3, 0.42], [0.2, 0.95, 0.42, 0.18]]
    for (const [x, y, w, h] of rust) m.box(w, h, 0.02, '#9a5a2c', x, y, 1.118)
    m.box(0.9, 0.02, 0.5, '#9a5a2c', -1.1, 1.672, -0.6)
  }
  root.add(m.mesh(matte))
  const fans = [-0.88, 0.88].map((x) => {
    const shroud = new Mold()
    shroud.add(new CylinderGeometry(0.74, 0.8, 0.26, 40, 1, true), fresh ? '#c9d3da' : '#94825e', { y: 0.13 })
    shroud.rod(0.73, 0.03, dark, 0, 0.01, 0, {}, 40)
    const ring = shroud.mesh(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }))
    ring.position.set(x, 1.67, 0)
    const blades = new Mold()
    for (let i = 0; i < 5; i++) blades.box(0.62, 0.025, 0.25, fresh ? '#8fa2b3' : '#6e6248', Math.cos((i / 5) * 6.283) * 0.36, 0, -Math.sin((i / 5) * 6.283) * 0.36, { ry: (i / 5) * 6.283, rx: 0 })
    blades.rod(0.14, 0.09, '#e8edf0', 0, -0.02, 0, {}, 20)
    const g = new Group()
    g.add(blades.mesh(matte))
    g.position.set(x, 1.81, 0)
    const guard = new Mold()
    for (const r of [0.28, 0.5, 0.72]) guard.add(new CylinderGeometry(r, r, 0.016, 40, 1, true), '#5c6875', { x, y: 1.94 })
    for (let i = 0; i < 4; i++) guard.box(1.46, 0.016, 0.022, '#5c6875', x, 1.935, 0, { ry: (i / 4) * Math.PI })
    root.add(ring, g, guard.mesh(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })))
    return g
  })
  return { root, fans }
}

/** `covered` is how much of the picture's left side lies behind the phone, in pixels. */
export function mountRoof(canvas: HTMLCanvasElement, covered: () => number, still: boolean): RoofScene {
  let goal = 0
  let at = 0
  let turned = 0
  let size = { w: 1, h: 1 }
  let hidden = 0
  const target = new Vector3()

  const stage = createStage({ canvas, transparent: true, shadows: true, resize, frame })
  const { scene, camera, renderer } = stage
  const look = dragToLook(canvas, stage.wake, { yaw: 0.9, up: 0.5, down: 0.28 })

  scene.add(new HemisphereLight('#f2faff', '#8fb7cf', 2.1))
  const sun = new DirectionalLight('#fff3dc', 2.9)
  sun.position.set(-8, 17, 9)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(2048)
  sun.shadow.normalBias = 0.03
  sun.shadow.radius = 2.5
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 })
  scene.add(sun)
  const matte = new MeshLambertMaterial({ vertexColors: true })

  /* The building: a corner of the school, seen from above */
  const b = new Mold()
  const [W, D] = [13, 10]
  b.box(W, 8.85, D, '#c97c5d', 0, -9, 0)
  b.box(W - 0.5, 0.06, D - 0.5, '#eceae3', 0, DECK - 0.06, 0)
  for (const [w, d, x, z] of [[W + 0.2, 0.3, 0, D / 2], [W + 0.2, 0.3, 0, -D / 2], [0.3, D + 0.2, W / 2, 0], [0.3, D + 0.2, -W / 2, 0]]) {
    b.box(w, 0.55, d, '#c97c5d', x, -0.06, z).box(w + 0.12, 0.09, d + 0.12, '#f1ece3', x, 0.49, z)
  }
  for (let i = 0; i < 6; i++) {
    b.box(1.25, 1.5, 0.06, '#35506f', -5.2 + i * 2.08, -2.5, D / 2).box(1.4, 0.1, 0.12, '#f1ece3', -5.2 + i * 2.08, -2.6, D / 2)
    b.box(1.25, 1.5, 0.06, '#35506f', -5.2 + i * 2.08, -5.4, D / 2).box(1.4, 0.1, 0.12, '#f1ece3', -5.2 + i * 2.08, -5.5, D / 2)
  }
  for (const y of [-2.5, -5.4]) {
    for (let i = 0; i < 4; i++) {
      for (const s of [-1, 1]) b.box(0.06, 1.5, 1.25, '#35506f', (s * W) / 2, y, -3.6 + i * 2.4)
    }
  }
  // Roof seams, a hatch, vents, conduit and a walkway
  for (let i = -2; i <= 2; i++) b.box(0.03, 0.012, D - 0.6, '#d3d0c7', i * 2.4, 0, 0)
  for (let i = 0; i < 6; i++) b.box(0.95, 0.04, 0.95, '#b9bdbf', -5.1 + i * 1.06, 0, 3.35)
  b.box(1.5, 0.45, 1.3, '#aab3ba', -5, 0, -3.4).box(1.6, 0.08, 1.4, '#c9d0d5', -5, 0.45, -3.4)
  for (const [x, z] of [[4.9, 3.4], [5.3, 2.5]]) b.rod(0.14, 0.8, '#cfd5d9', x, 0, z).rod(0.25, 0.12, '#aab3ba', x, 0.8, z)
  b.box(6.4, 0.09, 0.09, '#8a959e', -1.2, 0.12, -1.85).box(0.09, 0.09, 1.2, '#8a959e', 2, 0.12, -2.4)
  // The curb the units sit on
  b.box(3.5, CURB, 0.14, '#9aa4ac', 0, 0, 1).box(3.5, CURB, 0.14, '#9aa4ac', 0, 0, -1).box(0.14, CURB, 2.14, '#9aa4ac', 1.7, 0, 0).box(0.14, CURB, 2.14, '#9aa4ac', -1.7, 0, 0)
  b.box(3.3, 0.03, 1.9, '#1f2836', 0, 0.02, 0)
  scene.add(b.mesh(matte))
  const neighbours = [[-2.6, -3.5, 0.5], [2.6, -3.5, 0.5]].map(([x, z, s]) => {
    const u = buildUnit(true, matte)
    u.root.scale.setScalar(s)
    u.root.position.set(x, 0.05, z)
    scene.add(u.root)
    return u
  })

  const old = buildUnit(false, matte)
  const fresh = buildUnit(true, matte)
  scene.add(old.root, fresh.root)

  /* The duct that joins the unit to the building */
  const ductwork = new Mold()
  ductwork.box(1.5, 0.95, 1.25, '#dfe6ea', 0.75, 0.4, 0).box(0.09, 1.12, 1.42, '#9aa4ac', 0.06, 0.32, 0).box(0.09, 1.12, 1.42, '#9aa4ac', 1.46, 0.32, 0)
  ductwork.box(1.15, 1.35, 1.25, '#dfe6ea', 2.05, 0, 0).box(1.3, 0.09, 1.42, '#9aa4ac', 2.05, 0.03, 0)
  const duct = ductwork.mesh(matte)
  scene.add(duct)

  /* Hook, slings and cable */
  const hoist = new Group()
  const rig = new Mold()
  rig.box(0.5, 0.42, 0.34, '#f9b522', 0, 2.05, 0).rod(0.045, 30, '#39424e', 0, 2.4, 0, {}, 8).rod(0.12, 0.3, '#39424e', 0, 1.8, 0)
  rig.box(3.2, 0.12, 0.12, '#f9b522', 0, 1.62, 0.92).box(3.2, 0.12, 0.12, '#f9b522', 0, 1.62, -0.92)
  hoist.add(rig.mesh(matte, { cast: true }))
  const sling = new Mold()
  for (const x of [-1.5, 1.5]) {
    for (const z of [-0.92, 0.92]) {
      const long = Math.hypot(x, z, 0.45)
      const rod = new CylinderGeometry(0.03, 0.03, long, 6).translate(0, long / 2, 0)
      const from = new Vector3(x, 1.7, z)
      const way = new Vector3(0, 2.15, 0).sub(from).normalize()
      const helper = new Mesh(rod)
      helper.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way)
      helper.position.copy(from)
      helper.updateMatrix()
      sling.add(rod.applyMatrix4(helper.matrix), '#39424e')
      sling.rod(0.03, 1.75, '#39424e', x, -0.05, z, {}, 6)
    }
  }
  hoist.add(sling.mesh(matte))
  scene.add(hoist)

  /* The crew */
  const people = [0, 1].map((i) => {
    const g = new Group()
    g.add(person(CREW[0], i ? '#ffffff' : '#ffd84d').mesh(matte))
    g.scale.setScalar(2.05)
    scene.add(g)
    return g
  })

  /* A few clouds, level with the roof */
  const puff = new Mold()
  const rnd = seeded(5)
  for (const [x, y, z, s] of [[-13, -3.2, -6, 1.5], [12, -1.4, -10, 1.7], [-9, 5.4, -15, 1.2], [13.5, -6.4, 2, 1.25]]) {
    for (let i = 0; i < 7; i++) {
      const r = (0.7 + rnd() * 0.8) * s
      puff.add(new SphereGeometry(r, 20, 14), '#ffffff', { x: x + (i - 3) * 0.95 * s, y: y + rnd() * 0.5 * s + (3 - Math.abs(i - 3)) * 0.18 * s, z: z + (rnd() - 0.5) * s, scale: [1, 0.78, 1] })
    }
  }
  const clouds = puff.mesh(new MeshLambertMaterial({ vertexColors: true, emissive: '#5f93b5', emissiveIntensity: 0.35 }), {})
  scene.add(clouds)

  const UP = 9.5
  function resize(w: number, h: number) {
    size = { w, h }
    hidden = covered()
  }
  function frame(dt: number): boolean {
    let moving = look.step(dt)
    if (at !== goal) {
      // Whoever taps ahead of the crane makes it hurry through what it still owes.
      const step = (dt / PACE) * (goal < at ? 6 : goal - at > 1 ? 3 * (goal - at) : 1)
      at = still ? goal : Math.abs(goal - at) <= step ? goal : at + Math.sign(goal - at) * step
      moving = true
    }
    const s = (a: number, z: number) => smooth(a, z, at)

    // Old unit out: the hook comes down, takes it up and away.
    const gone = s(1.42, 1.95)
    const aside = s(1.6, 2)
    old.root.position.set(aside * 9, CURB + gone * UP, -aside * 3)
    old.root.rotation.y = aside * 0.5
    old.root.visible = at < 1.99
    // New unit in: down onto the curb, then the hook leaves.
    const down = s(2.05, 2.72)
    fresh.root.position.set((1 - s(2, 2.4)) * -6, CURB + (1 - down) * UP, (1 - s(2, 2.4)) * -2)
    fresh.root.rotation.y = (1 - down) * -0.45 + Math.sin(at * 14) * 0.03 * (1 - down)
    fresh.root.visible = at > 2.001

    if (at < 2) {
      const arrive = s(1, 1.38)
      hoist.position.set(old.root.position.x, CURB + mix(UP, 0, arrive) + gone * UP, old.root.position.z)
      hoist.rotation.y = old.root.rotation.y
      hoist.visible = at > 1.001 && at < 1.99
    } else {
      const leave = s(2.78, 3)
      hoist.position.set(fresh.root.position.x, fresh.root.position.y + leave * UP, fresh.root.position.z)
      hoist.rotation.y = fresh.root.rotation.y
      hoist.visible = at > 2.001 && at < 2.999
    }

    const joined = s(3.02, 3.4)
    duct.position.set(1.78 + (1 - joined) * 2.6, CURB * 0.5, 0)
    duct.scale.setScalar(Math.max(0.001, s(3, 3.18)))
    duct.visible = at > 3.001

    const power = s(3.5, 4)
    turned += dt * power * 15
    fresh.fans.forEach((f, i) => (f.rotation.y = turned * (i ? -1 : 1)))
    if (!still) neighbours.forEach((n) => n.fans.forEach((f) => (f.rotation.y = turned * 1.1)))
    if (power > 0 && !still) moving = true

    // Two people: up through the hatch, clear of the lift, then to work on the unit.
    const spots: [number, number, number][][] = [
      [[-5, -2.2, 0], [-2.7, 1.9, 0.9], [-4.3, 2.5, 0.9], [-4.3, 2.5, 0.9], [-0.9, 2.05, Math.PI], [1.2, 3.4, 2.7]],
      [[-5, -2.2, 0], [2.3, 2.1, -0.9], [3.6, 3, -0.9], [3.6, 3, -0.9], [3.9, 1.6, -2.4], [2.6, 3.2, -2.7]],
    ]
    people.forEach((p, i) => {
      const from = Math.min(4, Math.floor(at))
      const [a, z] = [spots[i][from], spots[i][from + 1]]
      const t = smooth(from === 2 ? 0.7 : 0.05, from === 1 ? 0.35 : from === 2 ? 0.98 : 0.6, at - from)
      const walking = t > 0.01 && t < 0.99
      p.position.set(mix(a[0], z[0], t), DECK + (walking ? Math.abs(Math.sin(at * 34)) * 0.07 : 0) - 1.9 * (1 - s(0, 0.18)), mix(a[1], z[1], t))
      p.rotation.y = walking && (a[0] !== z[0] || a[1] !== z[1]) ? Math.atan2(z[0] - a[0], z[1] - a[1]) : t > 0.5 ? z[2] : a[2]
      p.visible = at > 0.001
    })

    const aspect = (size.w - hidden) / size.h
    camera.fov = 27
    const lens = 2 * Math.tan((camera.fov * Math.PI) / 360)
    const yaw = 0.56 + look.yaw
    const pitch = 0.43 + look.pitch
    const far = Math.max(12.4 / (lens * clamp01(aspect)), 11.4 / lens)
    target.set(0.25, 0.15, 0.2)
    camera.position.set(
      target.x + Math.sin(yaw) * Math.cos(pitch) * far,
      target.y + Math.sin(pitch) * far,
      target.z + Math.cos(yaw) * Math.cos(pitch) * far,
    )
    camera.lookAt(target)
    camera.setViewOffset(size.w, size.h, -hidden / 2, 0, size.w, size.h)
    camera.updateProjectionMatrix()
    return moving
  }

  return {
    go(step) {
      goal = step
      stage.wake()
    },
    photo() {
      // Whoever taps fast still sends a picture of the finished job.
      at = goal
      frame(0)
      renderer.render(scene, camera)
      const shot = document.createElement('canvas')
      ;[shot.width, shot.height] = [480, 320]
      const c = shot.getContext('2d')!
      c.fillStyle = '#7cc4f0'
      c.fillRect(0, 0, 480, 320)
      const left = (hidden / size.w) * canvas.width
      const side = Math.min(canvas.width - left, canvas.height * 1.5) * 0.86
      c.drawImage(canvas, (canvas.width + left - side) / 2, Math.max(0, canvas.height * 0.46 - side / 3), side, side / 1.5, 0, 0, 480, 320)
      return shot.toDataURL('image/jpeg', 0.85)
    },
    dispose() {
      look.dispose()
      stage.dispose()
    },
  }
}
