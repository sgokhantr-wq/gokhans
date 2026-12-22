/** Ten working days as ten stacks of blocks. A sheet of glass marks the hours the crews have. */
import {

  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  ShadowMaterial,
  Vector3,
  type Object3D,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Mold, clamp01, mix, pinLabel, seeded, smooth } from '../../three/kit.ts'
import { createPicker } from '../../three/pick.ts'
import { createStage, dragToLook } from '../../three/stage.ts'
import { DAYS, load, type Plan, type Task } from './plan.ts'

/** Height of one hour of work. */
const HOUR = 0.115
const WIDE = 1.5
const TINTS = ['#ffffff', '#ffffff', '#7db9ea', '#3d7fc9', '#1f3f7d']

export interface StackLabels {
  days: HTMLElement[]
  over: HTMLElement[]
  glass: HTMLElement
  tip: HTMLElement
}

export interface Stacks {
  show: (tasks: Task[], plan: Plan, capacity: number) => void
  dispose: () => void
}

interface Block {
  task: Task
  mesh: Mesh<RoundedBoxGeometry, MeshLambertMaterial>
  from: Vector3
  to: Vector3
  day: number
  /** Seconds since the move began, and how long it lasts. */
  age: number
  wait: number
  jump: boolean
  /** 0 while a new block is still falling, 1 once it has landed. */
  heat: { value: number }
}

const xOf = (day: number) => (day - 4.5) * 2.02 + (day > 4 ? 0.45 : -0.45)

export function mountStacks(canvas: HTMLCanvasElement, labels: StackLabels, still: boolean): Stacks {
  const glassAt = { value: 0 }
  let glass = 0
  let glassGoal = 0
  let size = { w: 1, h: 1 }
  let hours: number[] = []
  const blocks = new Map<string, Block>()
  const spot = new Vector3()

  const stage = createStage({
    canvas,
    transparent: true,
    shadows: true,
    resize: (w, h) => {
      size = { w, h }
    },
    frame,
  })
  const { scene, camera } = stage
  const look = dragToLook(canvas, stage.wake, { yaw: 0.75, up: 0.5, down: 0.18 })
  const world = new Group()
  scene.add(world)
  scene.add(new HemisphereLight('#ffffff', '#b9d3ea', 2.35))
  const sun = new DirectionalLight('#fff4e0', 2.5)
  sun.position.set(-9, 17, 12)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(2048)
  sun.shadow.normalBias = 0.03
  sun.shadow.radius = 4
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 12, bottom: -10, near: 1, far: 50 })
  scene.add(sun)

  const floor = new Mesh(new PlaneGeometry(60, 40).rotateX(-Math.PI / 2), new ShadowMaterial({ color: '#123a6b', opacity: 0.2 }))
  floor.receiveShadow = true
  world.add(floor)
  const pads = new Mold()
  for (const [day] of DAYS.entries()) pads.soft(1.78, 0.06, 1.78, 0.03, '#b3d7ee', xOf(day), -0.03, 0)
  world.add(pads.mesh(new MeshLambertMaterial({ vertexColors: true }), { receive: true }))

  /* The glass: one sheet over both weeks, with bright cut edges. */
  const sheet = new Group()
  const [left, right, deep] = [xOf(0) - 1.35, xOf(9) + 1.35, 2.5]
  const middle = (left + right) / 2
  const pane = new Mesh(
    new PlaneGeometry(right - left, deep).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: '#4d9fe0', transparent: true, opacity: 0.2, side: 2, depthWrite: false }),
  )
  pane.position.x = middle
  const edges = new Mold()
    .box(right - left, 0.045, 0.045, '#ffffff', middle, -0.02, deep / 2)
    .box(right - left, 0.045, 0.045, '#ffffff', middle, -0.02, -deep / 2)
    .box(0.045, 0.045, deep, '#ffffff', left, -0.02, 0)
    .box(0.045, 0.045, deep, '#ffffff', right, -0.02, 0)
  sheet.add(pane, edges.mesh(new MeshBasicMaterial({ vertexColors: true }), {}))
  pane.renderOrder = 2
  world.add(sheet)

  /* Whatever rises above the glass turns hot. */
  const paint = (color: string, heat: { value: number }) => {
    const m = new MeshLambertMaterial({ color })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uGlass = glassAt
      shader.uniforms.uHeat = heat
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vHigh;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = (modelMatrix * vec4(position, 1.0)).y;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vHigh;\nuniform float uGlass, uHeat;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float hot = uHeat * smoothstep(uGlass - 0.004, uGlass + 0.012, vHigh);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.085, 0.025), hot);`,
        )
    }
    return m
  }

  const rnd = seeded(9)
  const picker = createPicker(
    canvas,
    camera,
    () => [...blocks.values()].map((b) => b.mesh),
    (hit, x, y) => point(hit, x, y),
  )
  let pointed: Object3D | null = null
  function point(hit: Object3D | null, x: number, y: number) {
    const block = [...blocks.values()].find((b) => b.mesh === hit)
    if (pointed !== hit) {
      if (pointed) ((pointed as Block['mesh']).material as MeshLambertMaterial).emissive.set('#000000')
      if (block) block.mesh.material.emissive.set('#26425f')
      pointed = hit
      stage.wake()
    }
    labels.tip.hidden = !block
    if (!block) return
    const { name, hours: h, due } = block.task
    labels.tip.textContent = `${name}: ${h} hours, promised for ${DAYS[due]}`
    pinLabel(labels.tip, x, y - 18, size, 1)
  }

  function frameUp() {
    const aspect = size.w / size.h
    const tall = smooth(1.5, 0.75, aspect)
    camera.fov = 26
    const lens = 2 * Math.tan((camera.fov * Math.PI) / 360)
    const yaw = mix(-0.42, -0.62, tall) + look.yaw
    const pitch = mix(0.3, 0.44, tall) + look.pitch
    // Fit both weeks across, whatever the angle.
    const across = mix(24.6, 23.2, tall)
    const far = Math.max(across / (lens * aspect), 8.7 / lens)
    spot.set(mix(-0.5, -1.1, tall), mix(2.75, 2.2, tall), 0)
    camera.position.set(
      spot.x + Math.sin(yaw) * Math.cos(pitch) * far,
      spot.y + Math.sin(pitch) * far,
      spot.z + Math.cos(yaw) * Math.cos(pitch) * far,
    )
    camera.lookAt(spot)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  const put = (el: HTMLElement, x: number, y: number, z: number, rise: number, right = 0) => {
    spot.set(x, y, z).project(camera)
    pinLabel(el, (spot.x * 0.5 + 0.5) * size.w + right, (0.5 - spot.y * 0.5) * size.h, size, rise)
  }

  const LAST = 0.75
  function frame(dt: number): boolean {
    let moving = look.step(dt)
    if (Math.abs(glassGoal - glass) > 0.002) {
      glass += (glassGoal - glass) * (1 - Math.exp(-dt * 6))
      moving = true
    } else glass = glassGoal
    glassAt.value = glass
    sheet.position.y = glass

    const settled: number[] = DAYS.map(() => 1)
    for (const b of blocks.values()) {
      if (b.age >= b.wait + LAST) continue
      b.age += dt
      moving = true
      const t = clamp01((b.age - b.wait) / LAST)
      const p = b.mesh.position
      if (b.jump) {
        const peak = Math.max(b.from.y, b.to.y) + 1.7
        p.x = mix(b.from.x, b.to.x, smooth(0.16, 0.82, t))
        p.z = mix(b.from.z, b.to.z, t) + Math.sin(t * Math.PI) * 1.1
        const land = smooth(0.6, 0.93, t)
        p.y = mix(mix(b.from.y, peak, smooth(0, 0.42, t)), b.to.y, land * land) + Math.sin(clamp01((t - 0.93) / 0.07) * Math.PI) * 0.05
      } else {
        const fall = clamp01(t / 0.72)
        const far = Math.abs(b.from.y - b.to.y) > 3
        p.lerpVectors(b.from, b.to, far ? fall * fall : smooth(0, 1, t))
        if (far) p.y += Math.sin(clamp01((t - 0.72) / 0.28) * Math.PI) * 0.12
      }
      b.heat.value = Math.max(b.heat.value, clamp01((t - 0.72) / 0.28))
      settled[b.day] = Math.min(settled[b.day], smooth(0.72, 1, t))
      if (t >= 1) p.copy(b.to)
    }

    frameUp()
    for (const [day, el] of labels.days.entries()) put(el, xOf(day), 0, 1.2, 0)
    for (const [day, el] of labels.over.entries()) {
      put(el, xOf(day), (hours[day] ?? 0) * HOUR + 0.2, 0, 1)
      el.style.opacity = settled[day].toFixed(2)
    }
    put(labels.glass, right, glass, deep / 2, 0.5, 64)
    return moving
  }

  let opened = false
  return {
    show(tasks, plan, capacity) {
      glassGoal = capacity * HOUR
      if (!opened || still) glass = glassGoal
      hours = load(tasks, plan)
      const ids = new Set(tasks.map((t) => t.id))
      for (const [id, b] of blocks) {
        if (ids.has(id)) continue
        world.remove(b.mesh)
        b.mesh.geometry.dispose()
        b.mesh.material.dispose()
        blocks.delete(id)
      }
      let order = 0
      for (const [day] of DAYS.entries()) {
        // Rush jobs land on top of what is already there.
        const pile = tasks.filter((t) => plan[t.id] === day).sort((a, b) => Number(!!a.rush) - Number(!!b.rush) || b.hours - a.hours)
        let y = 0
        for (const task of pile) {
          const h = task.hours * HOUR
          const to = new Vector3(xOf(day), y + h / 2, 0)
          y += h
          let b = blocks.get(task.id)
          if (!b) {
            const tint = task.rush ? '#ffb81f' : TINTS[Math.floor(rnd() * TINTS.length)]
            const heat = { value: 0 }
            const mesh = new Mesh(new RoundedBoxGeometry(WIDE, h - 0.035, WIDE, 3, 0.06), paint(tint, heat))
            mesh.castShadow = mesh.receiveShadow = true
            mesh.rotation.y = (rnd() - 0.5) * 0.07
            to.x += (rnd() - 0.5) * 0.05
            const from = to.clone().setY(to.y + 9)
            b = { task, mesh, from, to, day, age: 0, wait: opened ? 0 : 0.15 + order * 0.045, jump: false, heat }
            mesh.position.copy(from)
            blocks.set(task.id, b)
            world.add(mesh)
          } else if (b.to.distanceTo(to) > 0.06 || b.day !== day) {
            b.from = b.mesh.position.clone()
            b.jump = b.day !== day
            b.to = to
            b.day = day
            b.age = 0
            b.wait = b.jump ? (order % 12) * 0.05 : 0.25
          }
          if (still) {
            b.mesh.position.copy(b.to)
            b.heat.value = 1
            b.age = 9
          }
          order++
        }
      }
      opened = true
      stage.wake()
    },
    dispose() {
      picker.dispose()
      look.dispose()
      stage.dispose()
    },
  }
}
