/**
 * Four papers standing on a mirror. The reflection is not a trick of the light: it is the copy in the books,
 * a second sheet hanging under each one, and the pair can be turned over.
 */
import {
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  ShadowMaterial,
  Shape,
  type BufferGeometry,
  type CanvasTexture,
} from 'three'
import { INK } from '../../palette.ts'
import { mix, painted, smooth } from '../../three/kit.ts'
import { createStage, dragToLook } from '../../three/stage.ts'
import type { Paper } from './ledger.ts'

export interface LedgerScene {
  show: (papers: Paper[], turned: boolean) => void
  dispose: () => void
}

const [WIDE, TALL, THICK] = [2.62, 3.46, 0.1]
const STEP = 3.12
const FONT = '"Schibsted Grotesk Variable", Arial, sans-serif'
const [PX, PY] = [768, Math.round((768 * TALL) / WIDE)]
/** Must match the horizon in parts.css. */
const [LENS, PITCH] = [22, 0.115]

function sheet(): BufferGeometry {
  const s = new Shape()
  const [x, r] = [WIDE / 2, 0.13]
  s.moveTo(-x + r, 0)
    .lineTo(x - r, 0)
    .absarc(x - r, r, r, -Math.PI / 2, 0, false)
    .lineTo(x, TALL - r)
    .absarc(x - r, TALL - r, r, 0, Math.PI / 2, false)
    .lineTo(-x + r, TALL)
    .absarc(-x + r, TALL - r, r, Math.PI / 2, Math.PI, false)
    .lineTo(-x, r)
    .absarc(-x + r, r, r, Math.PI, Math.PI * 1.5, false)
  const g = new ExtrudeGeometry(s, { depth: THICK, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 })
  g.translate(0, 0, -THICK / 2)
  // The print goes straight through, so the back reads like a reflection of the front.
  const [at, uv] = [g.getAttribute('position'), g.getAttribute('uv')]
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / WIDE + 0.5, at.getY(i) / TALL)
  return g
}

function print(c: CanvasRenderingContext2D, p: Paper, books: boolean): void {
  c.fillStyle = books ? '#dff3e4' : '#ffffff'
  c.fillRect(0, 0, PX, PY)
  const left = 70
  c.fillStyle = INK
  c.font = `640 118px ${FONT}`
  c.letterSpacing = '-3px'
  c.fillText(p.title, left - 5, 160)
  c.letterSpacing = '0px'
  c.font = `450 46px ${FONT}`
  c.fillStyle = '#46506a'
  c.fillText(books ? 'in QuickBooks Online' : p.about, left, 230)
  const [size, gap] = [139, 24]
  for (let i = 0; i < 12; i++) {
    const [x, y] = [left + (i % 4) * (size + gap), 300 + Math.floor(i / 4) * (size + gap)]
    c.beginPath()
    c.roundRect(x, y, size, size, 16)
    if (i < p.count) {
      c.fillStyle = i >= p.count - p.wrong ? '#d1301b' : INK
      c.fill()
    } else {
      c.beginPath()
      c.roundRect(x + 3, y + 3, size - 6, size - 6, 14)
      c.lineWidth = 6
      c.strokeStyle = 'rgba(16,26,51,.25)'
      c.stroke()
    }
  }
  c.fillStyle = p.wrong ? '#d1301b' : INK
  c.font = `660 176px ${FONT}`
  c.letterSpacing = '-6px'
  c.fillText(String(p.count), left - 8, PY - 62)
  const w = c.measureText(String(p.count)).width
  c.letterSpacing = '0px'
  c.font = `560 52px ${FONT}`
  c.fillText(p.wrong ? `${p.wrong} never came` : 'boxes', left + w + 22, PY - 66)
}

interface Pair {
  pivot: Group
  ours: Group
  books: Group
  ink: CanvasTexture[]
  open: number
  speed: number
  to: number
  turn: number
  turnTo: number
  wait: number
  drawn: string
}

export function mountLedger(canvas: HTMLCanvasElement, still: boolean): LedgerScene {
  let size = { w: 1, h: 1 }
  let focus = 0
  let focusTo = 0
  let near = 1
  let nearTo = 1

  const stage = createStage({ canvas, transparent: true, shadows: true, resize: (w, h) => (size = { w, h }), frame })
  const { scene, camera } = stage
  const look = dragToLook(canvas, stage.wake, { yaw: 0.55, up: 0.25, down: 0.07 })

  scene.add(new HemisphereLight('#ffffff', '#ffd9b8', 2.5))
  const sun = new DirectionalLight('#fff1dd', 1.35)
  sun.position.set(-6, 9, 11)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(2048)
  sun.shadow.radius = 5
  sun.shadow.normalBias = 0.02
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 40 })
  scene.add(sun)

  const shape = sheet()
  const deep = new Color('#e9824a')
  const paper = (map: CanvasTexture) => {
    const m = new MeshLambertMaterial({ map })
    // Below the floor, a sheet takes on the colour of the floor, more the deeper it hangs.
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uDeep = { value: deep }
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vHigh;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvHigh = (modelMatrix * vec4(transformed, 1.0)).y;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vHigh;\nuniform vec3 uDeep;')
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight = mix(outgoingLight, uDeep, smoothstep(0.02, -0.02, vHigh) * clamp(0.32 - vHigh * 0.21, 0.0, 0.95));\n#include <opaque_fragment>',
        )
    }
    return m
  }

  const pairs: Pair[] = [0, 1, 2, 3].map((i) => {
    const ink = [0, 1].map(() => painted(PX, PY, () => {}, 12))
    const [ours, books] = ink.map((map) => {
      const g = new Group()
      const m = new Mesh(shape, paper(map))
      m.castShadow = m.receiveShadow = true
      g.add(m)
      return g
    })
    const pivot = new Group()
    pivot.add(ours, books)
    pivot.position.x = (i - 1.5) * STEP
    scene.add(pivot)
    return { pivot, ours, books, ink, open: 0, speed: 0, to: 0, turn: 0, turnTo: 0, wait: 0, drawn: '' }
  })

  /* Where the next papers will stand */
  const slot = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.2 })
  const slots = pairs.map((p) => {
    const m = new Mesh(shape, slot)
    m.scale.z = 0.001
    m.rotation.x = -Math.PI / 2
    m.position.set(p.pivot.position.x, 0.004, 0)
    scene.add(m)
    return m
  })

  const floor = new Mesh(new PlaneGeometry(80, 40).rotateX(-Math.PI / 2), new ShadowMaterial({ color: '#8a3300', opacity: 0.2 }))
  floor.receiveShadow = true
  scene.add(floor)

  function frame(dt: number): boolean {
    let moving = look.step(dt)
    pairs.forEach((p, i) => {
      if (p.wait > 0 && !still) {
        p.wait -= dt
        moving = true
      } else if (still) {
        p.open = p.to
        p.turn = p.turnTo
      } else {
        for (let k = 0; k < 2; k++) {
          p.speed += ((p.to - p.open) * 95 - p.speed * 13) * (dt / 2)
          p.open += p.speed * (dt / 2)
        }
        const left = p.turnTo - p.turn
        const pace = Math.min(Math.abs(left), dt / 0.85)
        p.turn += Math.sign(left) * pace
        if (Math.abs(p.speed) > 0.002 || Math.abs(p.to - p.open) > 0.001 || pace > 0) moving = true
      }
      // Papers pop up from the floor like a pop-up book, and their copies pop down.
      p.ours.rotation.x = (-Math.PI / 2) * (1 - p.open)
      p.books.rotation.x = (-Math.PI / 2) * (1 + p.open)
      p.pivot.rotation.x = -Math.PI * smooth(0, 1, p.turn)
      p.pivot.visible = p.open > 0.004
      slots[i].visible = p.open < 0.5
    })
    focus += (focusTo - focus) * (still ? 1 : 1 - Math.exp(-dt * 4.5))
    near += (nearTo - near) * (still ? 1 : 1 - Math.exp(-dt * 4.5))
    if (Math.abs(focusTo - focus) + Math.abs(nearTo - near) > 0.002) moving = true

    const aspect = size.w / size.h
    const wide = smooth(1, 1.6, aspect)
    camera.fov = LENS
    const lens = 2 * Math.tan((LENS * Math.PI) / 360)
    // Wide screens show all four. Narrow ones follow the paper that was just written.
    const across = mix(mix(STEP * 1.95, STEP * 4.2, near), STEP * 4.45, wide)
    const far = Math.max(across / (lens * aspect), mix(9.4, 8.1, wide) / lens)
    const x = mix(focus * (1 - near), 0, wide)
    const yaw = mix(0.2, 0.3, wide) + look.yaw
    const pitch = PITCH + look.pitch
    camera.position.set(x + Math.sin(yaw) * Math.cos(pitch) * far, Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far)
    camera.lookAt(x, 0, 0)
    camera.updateProjectionMatrix()
    return moving
  }

  return {
    show(papers, turned) {
      papers.forEach((paper, i) => {
        const p = pairs[i]
        const key = JSON.stringify([paper.count, paper.wrong])
        if (key !== p.drawn) {
          p.drawn = key
          p.ink.forEach((t, books) => {
            print((t.image as HTMLCanvasElement).getContext('2d')!, paper, !!books)
            t.needsUpdate = true
          })
        }
        p.to = paper.written ? 1 : 0
        if (p.turnTo !== (turned ? 1 : 0)) {
          p.turnTo = turned ? 1 : 0
          p.wait = i * 0.09
        }
      })
      const last = papers.filter((p) => p.written).length - 1
      focusTo = (Math.max(0.5, last - 0.5) - 1.5) * STEP
      nearTo = last === 3 ? 1 : 0
      stage.wake()
    },
    dispose() {
      look.dispose()
      stage.dispose()
    },
  }
}
