/** A circular connector that comes apart along its axis. A generic one, modelled for this page. */
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  Shape,
  TorusGeometry,
  Vector3,
  type Material,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { clamp01, mix, pinLabel, smooth } from '../../three/kit.ts'
import { createStage, dragToLook } from '../../three/stage.ts'

export interface ConnectorScene {
  /** 0 is assembled, 1 is fully apart. */
  pull: (to: number) => void
  /** Share of each part that is missing, from 0 to 1, by part id. */
  missing: (share: Record<string, number>) => void
  point: (id: string | null) => void
  dispose: () => void
}

/** Every part, front to back: where it sits along the axis when assembled and when apart, and where its label goes. */
const PLACES: [id: string, together: number, apart: number, label: number][] = [
  ['nut', -0.98, -6.1, -2.35],
  ['ring', -0.36, -4.3, 2.1],
  ['shell', -0.35, -2.55, 2.2],
  ['insert', -0.42, -0.35, -1.95],
  ['contacts', -0.3, 1.5, 1.75],
  ['grommet', 0.42, 3.35, -1.85],
  ['backshell', 1.62, 5.55, 2.15],
]

/** 37 places: one in the middle, then rings of 6, 12 and 18. */
const HOLES: [y: number, z: number][] = [[0, 0]]
for (const [n, r] of [[6, 0.36], [12, 0.71], [18, 1.06]]) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (n === 12 ? Math.PI / 12 : 0)
    HOLES.push([Math.cos(a) * r, Math.sin(a) * r])
  }
}

/**
 * Turns an outline (distance along the axis, radius) into a solid around the x axis: smooth around it,
 * crisp along it. The outline runs front to back on the outside and back to front on the inside.
 */
function spun(outline: [x: number, r: number][], sides = 96): BufferGeometry {
  const position: number[] = []
  const normal: number[] = []
  for (let i = 1; i < outline.length; i++) {
    const [x0, r0] = outline[i - 1]
    const [x1, r1] = outline[i]
    const long = Math.hypot(x1 - x0, r1 - r0) || 1
    const [nx, nr] = [(r0 - r1) / long, (x1 - x0) / long]
    for (let k = 0; k < sides; k++) {
      const [a, b] = [(k / sides) * Math.PI * 2, ((k + 1) / sides) * Math.PI * 2]
      const put = (x: number, r: number, t: number) => {
        position.push(x, Math.cos(t) * r, Math.sin(t) * r)
        normal.push(nx, Math.cos(t) * nr, Math.sin(t) * nr)
      }
      put(x0, r0, a)
      put(x0, r0, b)
      put(x1, r1, a)
      put(x1, r1, a)
      put(x0, r0, b)
      put(x1, r1, b)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  return g
}

/** A ring with ridges to grip. */
function knurled(outer: number, inner: number, length: number, teeth: number, bite: number): BufferGeometry {
  const s = new Shape()
  const n = teeth * 8
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const r = outer - bite * smooth(0.2, 0.8, 0.5 + 0.5 * Math.cos(a * teeth))
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  s.holes.push(new Path().absarc(0, 0, inner, 0, Math.PI * 2, true))
  const g = new ExtrudeGeometry(s, { depth: length - 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 64 })
  g.translate(0, 0, -(length - 0.12) / 2).rotateY(Math.PI / 2)
  g.deleteAttribute('uv')
  return g.index ? g.toNonIndexed() : g
}

const join = (...parts: BufferGeometry[]): BufferGeometry => {
  const plain = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    return g
  })
  return mergeGeometries(plain)!
}

/** An outline of a part that is not there. */
const ghost = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uColor: { value: new Color('#c8210d') } },
    vertexShader: `
      varying vec3 vN; varying vec3 vE;
      void main() {
        mat4 m = modelViewMatrix;
        #ifdef USE_INSTANCING
          m = modelViewMatrix * instanceMatrix;
        #endif
        vec4 p = m * vec4(position, 1.0);
        vN = normalize(mat3(m) * normal); vE = normalize(-p.xyz);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying vec3 vN; varying vec3 vE;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vE))), 1.6);
        gl_FragColor = vec4(uColor, 0.1 + 0.75 * rim);
        #include <colorspace_fragment>
      }`,
  })

export function mountConnector(canvas: HTMLCanvasElement, tags: Map<string, HTMLElement>, still: boolean): ConnectorScene {
  let size = { w: 1, h: 1 }
  let goal = 0
  let apart = 0
  let pointed: string | null = null
  const spot = new Vector3()

  const stage = createStage({ canvas, transparent: true, shadows: true, resize: (w, h) => (size = { w, h }), frame })
  const { scene, camera, renderer } = stage
  const look = dragToLook(canvas, stage.wake, { yaw: 1.1, up: 0.6, down: 0.5 })

  /* A small photo studio for the metal to reflect: bright boxes on a warm wall. */
  const studio = new Scene()
  studio.background = new Color('#a59b86')
  const lamp = (w: number, h: number, x: number, y: number, z: number, power: number, color = '#ffffff') => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: 2 }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    studio.add(m)
  }
  lamp(14, 7, 0, 10, 2, 9)
  lamp(5, 12, -11, 2, 7, 6)
  lamp(3, 12, 12, 1, 4, 4, '#fff1d0')
  lamp(16, 3, 0, -9, 6, 1.1, '#ffd257')
  lamp(3, 9, 3, 1, 13, 2.4)
  lamp(2.4, 14, -5, 0, 12, 0.02)
  lamp(14, 1.6, 0, 6, 11, 0.02)
  const maker = new PMREMGenerator(renderer)
  const light = maker.fromScene(studio, 0.025)
  scene.environment = light.texture
  maker.dispose()
  const sun = new DirectionalLight('#fff6e2', 2.4)
  sun.position.set(-5, 14, 9)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(2048)
  sun.shadow.radius = 9
  sun.shadow.normalBias = 0.03
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 45 })
  scene.add(sun)

  const metal = (color: string, roughness: number) => new MeshStandardMaterial({ color, metalness: 1, roughness })
  const nickel = metal('#dfe3e8', 0.25)
  const black = new MeshStandardMaterial({ color: '#1c222e', metalness: 0.55, roughness: 0.36 })
  const gold = metal('#ffbd45', 0.2)
  const plastic = new MeshStandardMaterial({ color: '#17655f', metalness: 0, roughness: 0.42 })
  const silicone = new MeshStandardMaterial({ color: '#e2452c', metalness: 0, roughness: 0.5 })
  const rubber = new MeshStandardMaterial({ color: '#14171d', metalness: 0, roughness: 0.55 })
  const hollow = new MeshStandardMaterial({ color: '#0a1210', roughness: 0.9 })

  /* Shapes */
  const nut = join(
    knurled(2.06, 1.74, 1.05, 44, 0.075),
    spun([[0.52, 1.74], [0.52, 1.97], [0.7, 1.97], [0.76, 1.9], [0.76, 1.74]]),
    spun([[-0.62, 1.74], [-0.62, 1.95], [-0.52, 1.97], [-0.52, 1.74]]),
  )
  const ring = new TorusGeometry(1.64, 0.075, 16, 96).rotateY(Math.PI / 2)
  const threads: [number, number][] = []
  for (let i = 0; i < 9; i++) threads.push([0.56 + i * 0.085, 1.56], [0.6 + i * 0.085, 1.49])
  const keys = [0, 1.9, 2.75, 3.9, 4.6].map((a) =>
    new BoxGeometry(0.95, 0.075, 0.2).translate(-0.62, 1.62, 0).rotateX(a),
  )
  const shell = join(
    spun([
        [-1.15, 1.39], [-1.15, 1.55], [-1.1, 1.6], [-0.08, 1.6], [-0.08, 1.56], [0.08, 1.56], [0.08, 1.74], [0.14, 1.8], [0.4, 1.8], [0.46, 1.74], [0.46, 1.58],
        ...threads, [1.38, 1.46], [1.38, 1.39], [-1.15, 1.39],
    ]),
    ...keys,
  )
  const insert = join(
    spun([[-0.55, 0], [-0.55, 1.3], [-0.5, 1.35], [0.5, 1.35], [0.5, 0]]),
    new BoxGeometry(0.9, 0.09, 0.22).translate(0, 1.36, 0),
  )
  const grommet = spun([[-0.3, 0], [-0.3, 1.3], [-0.24, 1.35], [0.24, 1.35], [0.3, 1.3], [0.3, 0]])
  const backshell = join(
    knurled(1.86, 1.42, 0.62, 36, 0.07).translate(-0.62, 0, 0),
    spun([[-0.32, 1.42], [-0.32, 1.7], [-0.1, 1.7], [0.5, 1.12], [1.35, 1.12], [1.4, 1.07], [1.4, 0.94], [0.45, 0.94], [-0.15, 1.42], [-0.32, 1.42]]),
    new BoxGeometry(0.5, 0.36, 2.75).translate(1.02, 1.0, 0),
    new BoxGeometry(0.5, 0.36, 2.75).translate(1.02, -1.0, 0),
    new CylinderGeometry(0.12, 0.12, 2.3, 18).translate(1.02, 0, 1.22),
    new CylinderGeometry(0.12, 0.12, 2.3, 18).translate(1.02, 0, -1.22),
    new CylinderGeometry(0.2, 0.2, 0.16, 18).translate(1.02, 1.24, 1.22),
    new CylinderGeometry(0.2, 0.2, 0.16, 18).translate(1.02, 1.24, -1.22),
  )
  const pin = spun([[-0.98, 0], [-0.96, 0.03], [-0.88, 0.062], [-0.2, 0.062], [-0.16, 0.115], [0.02, 0.115], [0.06, 0.085], [0.42, 0.085], [0.46, 0.115], [0.6, 0.115], [0.64, 0.085], [0.98, 0.085], [0.98, 0]], 20)

  /* Parts: a solid and a ghost each, one of them shown. */
  const axis = new Group()
  scene.add(axis)
  const ghostly = ghost()
  const groups = new Map<string, Group>()
  const swap = new Map<string, (share: number) => void>()
  const simple = (id: string, shape: BufferGeometry, material: Material, extra?: Mesh) => {
    const g = new Group()
    const solid = new Mesh(shape, material)
    solid.castShadow = solid.receiveShadow = true
    const gone = new Mesh(shape, ghostly)
    gone.visible = false
    g.add(solid, gone)
    if (extra) g.add(extra)
    groups.set(id, g)
    swap.set(id, (share) => {
      gone.visible = share > 0
      solid.visible = !gone.visible
      if (extra) extra.visible = solid.visible
    })
  }
  const holes = (x: number) => {
    const m = new InstancedMesh(new CylinderGeometry(0.135, 0.135, 0.02, 20).rotateZ(Math.PI / 2), hollow, HOLES.length * 2)
    HOLES.forEach(([y, z], i) => {
      m.setMatrixAt(i, new Matrix4().makeTranslation(-x, y, z))
      m.setMatrixAt(i + HOLES.length, new Matrix4().makeTranslation(x, y, z))
    })
    return m
  }
  simple('nut', nut, black)
  simple('ring', ring, rubber)
  simple('shell', shell, nickel)
  simple('insert', insert, plastic, holes(0.548))
  simple('grommet', grommet, silicone, holes(0.299))
  simple('backshell', backshell, nickel)
  {
    const g = new Group()
    const solid = new InstancedMesh(pin, gold, HOLES.length)
    const gone = new InstancedMesh(pin, ghostly, HOLES.length)
    solid.castShadow = true
    // Missing ones go from the outside in.
    const spots = [...HOLES].map(([y, z]) => new Matrix4().makeTranslation(0, y, z))
    spots.forEach((m, i) => solid.setMatrixAt(i, m))
    ;[...spots].reverse().forEach((m, i) => gone.setMatrixAt(i, m))
    solid.frustumCulled = gone.frustumCulled = false
    g.add(solid, gone)
    groups.set('contacts', g)
    swap.set('contacts', (share) => {
      const lost = Math.ceil(share * HOLES.length)
      solid.count = HOLES.length - lost
      gone.count = lost
    })
    swap.get('contacts')!(0)
  }
  for (const [id] of PLACES) axis.add(groups.get(id)!)

  const floor = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new ShadowMaterial({ color: '#7a4d00', opacity: 0.3 }))
  floor.position.y = -3.4
  floor.receiveShadow = true
  scene.add(floor)

  function frame(dt: number): boolean {
    let moving = look.step(dt)
    if (Math.abs(goal - apart) > 0.0006 && !still) {
      apart += (goal - apart) * (1 - Math.exp(-dt * 7))
      moving = true
    } else apart = goal

    const aspect = size.w / size.h
    const wide = smooth(1.1, 1.7, aspect)
    for (const [i, [id, together, out]] of PLACES.entries()) {
      const g = groups.get(id)!
      // The ends let go first.
      const lead = Math.abs(i - 3) / 3
      const t = smooth(0, 1, clamp01(apart * 1.35 - (1 - lead) * 0.35))
      g.position.x = mix(together, out, t)
      const lift = pointed === id ? 1.07 : 1
      const s = g.scale.x + (lift - g.scale.x) * (1 - Math.exp(-dt * 12))
      if (Math.abs(s - lift) > 0.002) moving = true
      g.scale.setScalar(s)
    }
    axis.rotation.set(0, 0, mix(0.1, 0.33, wide))
    axis.rotation.x = look.pitch * 0.4

    camera.fov = 24
    const lens = 2 * Math.tan((camera.fov * Math.PI) / 360)
    const yaw = -0.62 + look.yaw
    const pitch = 0.2 + look.pitch
    const open = smooth(0, 1, apart)
    const across = mix(mix(7.6, 14.2, open), mix(10.5, 18.6, open), wide)
    const far = Math.max(across / (lens * aspect), mix(mix(5.4, 7.2, open), mix(5.2, 10.7, open), wide) / lens)
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * far, Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far)
    camera.lookAt(0, 0, 0)
    // On wide screens it starts beside the question and moves over as it opens up.
    camera.setViewOffset(size.w, size.h, -size.w * wide * mix(0.2, -0.035, open), size.h * wide * mix(-0.03, 0.045, open), size.w, size.h)
    camera.updateMatrixWorld()
    axis.updateMatrixWorld()

    for (const [id, , , away] of PLACES) {
      const el = tags.get(id)
      if (!el) continue
      const up = away > 0
      spot.setFromMatrixPosition(groups.get(id)!.matrixWorld)
      spot.y += away
      spot.project(camera)
      pinLabel(el, (spot.x * 0.5 + 0.5) * size.w, (0.5 - spot.y * 0.5) * size.h, size, up ? 1 : 0)
      el.style.opacity = smooth(0.55, 0.85, apart).toFixed(2)
    }
    return moving
  }

  return {
    pull(to) {
      goal = to
      stage.wake()
    },
    missing(share) {
      for (const [id, set] of swap) set(share[id] ?? 0)
      stage.wake()
    },
    point(id) {
      pointed = id
      stage.wake()
    },
    dispose() {
      look.dispose()
      light.dispose()
      stage.dispose()
    },
  }
}
