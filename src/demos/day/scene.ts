/** Runs the miniature town: the clock, the camera, the crews and the labels over each site. */
import { DirectionalLight, Fog, HemisphereLight, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three'
import { CREW } from '../../palette.ts'
import { glowTexture, mix, smooth } from '../../three/kit.ts'
import { createLens } from '../../three/lens.ts'
import { createStage, dragToLook } from '../../three/stage.ts'
import { buildCrew } from './crew.ts'
import { buildHeavens } from './heavens.ts'
import { DAY, progress, vanAt, type Day } from './plan.ts'
import { PLACES, type PlaceId } from './roads.ts'
import { newSky, skyAt } from './sky.ts'
import { buildTown } from './town.ts'

/** Real seconds per hour of the working day. */
const PACE = 4.4
const HOLD = 2.6

/** Where each label floats, above its building. */
const PINS: Record<PlaceId, [number, number, number]> = {
  yard: [-26, 5.4, -3.4],
  school: [-6, 4, -5.4],
  clinic: [7.4, 7.2, -3.4],
  tower: [19.6, 6.6, -1.6],
  depot: [38.6, 4.6, -4.6],
  hotel: [-2.6, 11, -21],
}

/** Where the two people of a crew stand while they work, one spot per crew so nobody overlaps. */
const SPOTS: Record<Exclude<PlaceId, 'yard'>, [number, number]> = {
  school: [-3.2, 0.9],
  clinic: [6.2, 0.9],
  tower: [15.6, 0.9],
  depot: [36, 0.9],
  hotel: [4, -18.6],
}

export interface DayEvents {
  hour: (hour: number) => void
  ready: () => void
}

export interface DayScene {
  setHour: (hour: number, how?: { glide?: boolean }) => void
  setPlaying: (on: boolean) => void
  setDay: (day: Day) => void
  /** Move the camera closer to one site, or back out. */
  focus: (place: PlaceId | null) => void
  dispose: () => void
}

export interface DayOptions {
  canvas: HTMLCanvasElement
  /** The floating label of each site. */
  pins: Map<PlaceId, HTMLElement>
  day: Day
  /** The part of the picture that nothing covers, from top to bottom, in pixels. */
  clear: () => [top: number, bottom: number]
  on: DayEvents
}

export function mountDay({ canvas, pins, day, clear, on }: DayOptions): DayScene {
  const roomy = window.matchMedia('(min-width: 900px) and (pointer: fine)').matches
  const glow = glowTexture()
  const sky = newSky()
  let hour = 6
  let goal: number | null = null
  let playing = false
  let held = 0
  let rewinding = false
  let near: PlaceId | null = null
  let zoom = 0
  let first = true
  let size = { w: 1, h: 1, top: 0, bottom: 1 }
  const spot = new Vector3()
  const center = new Vector3()

  const stage = createStage({
    canvas,
    shadows: true,
    density: 2,
    antialias: !roomy,
    resize(w, h, density) {
      const [top, bottom] = clear()
      size = { w, h, top, bottom }
      lens?.resize(w * density, h * density)
    },
    frame,
    draw: () => (lens ? lens.draw(stage.scene, stage.camera) : stage.renderer.render(stage.scene, stage.camera)),
  })
  const { scene, camera, renderer } = stage
  const lens = roomy ? createLens(renderer) : null
  const look = dragToLook(canvas, stage.wake, { yaw: 0.62, up: 0.22, down: 0.1 })

  const town = buildTown(roomy ? 1 : 0.5)
  const heavens = buildHeavens(glow)
  scene.add(town.root, heavens.root)
  const fog = new Fog('#ffffff', 62, 215)
  scene.fog = fog
  const fill = new HemisphereLight('#ffffff', '#ffffff', 1)
  const sun = new DirectionalLight('#ffffff', 1)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(roomy ? 4096 : 2048)
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.04
  sun.shadow.radius = 2.2
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 42, bottom: -40, near: 10, far: 260 })
  sun.target.position.set(4, 0, -6)
  const moon = new DirectionalLight('#8fa8ff', 0)
  moon.position.set(-40, 60, 50)
  scene.add(fill, sun, sun.target, moon)

  const crews = CREW.map((_, i) => buildCrew(i, glow))
  for (const c of crews) {
    scene.add(c.van, ...c.people)
  }
  const ring = new Mesh(
    new RingGeometry(1.5, 1.72, 48).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false }),
  )
  ring.position.y = 0.07
  scene.add(ring)

  /** Picks the framing for the shape of the window. */
  function frameUp() {
    const aspect = size.w / size.h
    const tall = smooth(1.35, 0.62, aspect)
    // On narrow screens the picture follows the day from the yard to the sites.
    const drift = smooth(6.1, 7.6, hour)
    camera.fov = mix(33, 42, tall)
    const across = mix(mix(60, 74, smooth(1.4, 2.2, aspect)), 34, tall)
    const lens = 2 * Math.tan((camera.fov * Math.PI) / 360)
    let far = across / (lens * aspect)
    center.set(mix(3, mix(-21, 7, drift), tall), 3.4, -5)
    let yaw = mix(0.06, 0.1, tall)
    let pitch = mix(0.135, 0.2, tall)
    if (zoom > 0.001) {
      spot.set(PINS[lastNear][0], 1.8, PINS[lastNear][2] + 2.4)
      center.lerp(spot, zoom)
      // Close enough that one site fills the open part of the picture.
      far = mix(far, size.h / (lens * Math.min((size.bottom - size.top) / 12, size.w / 17)), zoom)
      pitch = mix(pitch, 0.32, zoom)
      yaw = mix(yaw, -0.2, zoom)
    }
    yaw += look.yaw
    pitch += look.pitch
    camera.position.set(
      center.x + Math.sin(yaw) * Math.cos(pitch) * far,
      center.y + Math.sin(pitch) * far,
      center.z + Math.cos(yaw) * Math.cos(pitch) * far,
    )
    camera.lookAt(center)
    camera.clearViewOffset()
    camera.updateMatrixWorld()
    // Slide the picture so the front street runs just above whatever covers the bottom, leaving the sky to the headline.
    spot.set(center.x, 0, 11).project(camera)
    const street = (0.5 - spot.y * 0.5) * size.h
    const shift = mix(street - size.bottom + 4, (size.h - size.top - size.bottom) / 2, zoom)
    camera.setViewOffset(size.w, size.h, 0, shift, size.w, size.h)
  }
  let lastNear: PlaceId = 'school'

  function place() {
    skyAt(hour, sky)
    heavens.update(hour, sky)
    town.update(hour, sky)
    fog.color.copy(sky.horizon)
    fill.color.copy(sky.above)
    fill.groundColor.copy(sky.below)
    fill.intensity = sky.fill * 1.28
    sun.color.copy(sky.sun)
    sun.intensity = sky.sunPower
    sun.position.copy(sun.target.position).addScaledVector(sky.sunFrom, 130)
    moon.intensity = sky.night * 1.15

    crews.forEach((c, i) => {
      const pose = vanAt(day[i], hour)
      c.van.position.set(pose.x, 0, pose.z)
      c.van.rotation.y = pose.heading
      c.lights(sky.night * (pose.driving ? 1 : 0.22))
      const leg = day[i].find((l) => l.kind === 'work' && hour > l.from + 0.02 && hour < l.to - 0.02)
      c.people.forEach((p, k) => {
        p.visible = !!leg
        if (!leg || leg.place === 'yard') return
        const [x, z] = SPOTS[leg.place]
        const pop = smooth(leg.from, leg.from + 0.12, hour) * (1 - smooth(leg.to - 0.12, leg.to, hour))
        const pace = Math.sin(hour * 9 + i * 2 + k * 2.6)
        p.position.set(x + i * 0.95 + k * 0.7 + pace * 0.22, Math.abs(Math.sin(hour * 30 + k)) * 0.03, z + k * 0.35)
        p.rotation.y = Math.PI + pace * 0.9
        p.scale.setScalar(1.2 * pop)
      })
    })
  }

  /** Moves the HTML labels to where their buildings are on screen and tells them how the work is going. */
  function label() {
    for (const [id, el] of pins) {
      spot.set(...PINS[id]).project(camera)
      const x = (spot.x * 0.5 + 0.5) * size.w
      const y = (0.5 - spot.y * 0.5) * size.h
      const shown = spot.z < 1 && x > 24 && x < size.w - 24
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`
      let state = shown ? 'idle' : 'off'
      if (shown && id !== 'yard') {
        for (const [crew, legs] of day.entries()) {
          const leg = legs.find((l) => l.kind === 'work' && l.place === id && hour >= l.from && hour < l.to)
          if (!leg) continue
          state = leg.late && hour > leg.job!.by ? 'late' : 'busy'
          el.style.setProperty('--crew', CREW[crew])
          el.style.setProperty('--done', progress(leg, hour).toFixed(3))
        }
        const all = day.flat().filter((l) => l.kind === 'work' && l.place === id)
        if (state === 'idle' && all.length && all.every((l) => hour >= l.to)) state = 'done'
      }
      if (id === near) state += ' near'
      if (el.dataset.state !== state) el.dataset.state = state
    }
  }

  function frame(dt: number): boolean {
    let moving = look.step(dt)
    if (goal !== null) {
      const step = (goal - hour) * (1 - Math.exp(-dt * 3.4))
      hour += Math.sign(step) * Math.max(Math.abs(step), dt * 0.12)
      if (Math.abs(goal - hour) < 0.012 || Math.sign(goal - hour) !== Math.sign(step)) {
        hour = goal
        goal = null
        rewinding = false
      }
      on.hour(hour)
      moving = true
    } else if (playing) {
      if (hour >= DAY.close) {
        held += dt
        if (held > HOLD) {
          held = 0
          goal = 6
          rewinding = true
        }
      } else {
        hour = Math.min(DAY.close, hour + dt / PACE)
        on.hour(hour)
      }
      moving = true
    }
    const wanted = near ? 1 : 0
    if (Math.abs(zoom - wanted) > 0.0008) {
      zoom += (wanted - zoom) * (1 - Math.exp(-dt * (rewinding ? 6 : 3.2)))
      moving = true
    } else zoom = wanted

    place()
    frameUp()
    camera.updateProjectionMatrix()
    label()
    if (lens) {
      spot.set(center.x, 0.5, mix(2, center.z, zoom)).project(camera)
      lens.focus(spot.y * 0.5 + 0.5)
    }
    const mark = ring.material
    mark.opacity = zoom * 0.9
    if (near && near !== 'yard') ring.position.set(PLACES[near].slots[0].x, 0.07, PLACES[near].slots[0].z)
    if (first) {
      first = false
      requestAnimationFrame(on.ready)
    }
    return moving
  }

  return {
    setHour(to, how) {
      if (how?.glide) goal = to
      else {
        goal = null
        hour = to
      }
      held = 0
      rewinding = false
      stage.wake()
    },
    setPlaying(value) {
      playing = value
      stage.wake()
    },
    setDay(next) {
      day = next
      stage.wake()
    },
    focus(to) {
      if (to) lastNear = to
      near = to
      stage.wake()
    },
    dispose() {
      look.dispose()
      lens?.dispose()
      glow.dispose()
      stage.dispose()
    },
  }
}
