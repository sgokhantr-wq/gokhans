/** The four crews: their vans, their lights and the people who do the work. */
import {
  AdditiveBlending,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  type Material,
  type Texture,
} from 'three'
import { CREW } from '../../palette.ts'
import { Mold } from '../../three/kit.ts'

export interface CrewModel {
  van: Group
  people: Group[]
  lights: (power: number) => void
}

function van(color: string): Mold {
  const m = new Mold()
  const side = new Shape()
  side.moveTo(-0.92, 0.2)
  side.lineTo(-0.92, 0.94)
  side.lineTo(0.28, 0.94)
  side.lineTo(0.62, 0.6)
  side.lineTo(0.9, 0.5)
  side.lineTo(0.92, 0.2)
  side.closePath()
  const shell = new ExtrudeGeometry(side, { depth: 0.7, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 3 })
  // The outline is drawn along z, so turn it from the xy plane to face forward.
  shell.translate(0, 0, -0.35).rotateY(-Math.PI / 2)
  m.add(shell, color)
  m.box(0.6, 0.02, 0.44, '#22344d', 0, 0, 0, { y: 0.79, z: 0.485, rx: 0.79 })
  for (const s of [-1, 1]) {
    m.box(0.02, 0.24, 0.34, '#22344d', s * 0.4, 0.6, 0.2)
    m.box(0.02, 0.3, 0.9, '#ffffff', s * 0.4, 0.44, -0.42)
    m.box(0.1, 0.1, 0.06, '#fff6da', s * 0.27, 0.34, 0.95)
    m.box(0.1, 0.14, 0.04, '#c22d1f', s * 0.32, 0.36, -0.965)
    for (const z of [-0.56, 0.58]) {
      m.rod(0.19, 0.14, '#1b222d', 0, 0, 0, { x: s * 0.34, y: 0.19, z, rz: Math.PI / 2 }, 16)
      m.rod(0.09, 0.02, '#cfd6db', 0, 0, 0, { x: s * 0.42, y: 0.19, z, rz: Math.PI / 2 }, 12)
    }
    m.box(0.035, 0.035, 1.35, '#e9edf0', s * 0.16, 1.05, -0.25)
  }
  for (let i = 0; i < 7; i++) m.box(0.32, 0.03, 0.03, '#e9edf0', 0, 1.05, -0.85 + i * 0.2)
  m.box(0.7, 0.06, 0.05, '#7d8894', 0, 0.98, -0.62).box(0.7, 0.06, 0.05, '#7d8894', 0, 0.98, 0.1)
  return m
}

/** One worker, about 0.86 tall. */
export function person(color: string, hat: string): Mold {
  const m = new Mold()
  m.box(0.09, 0.3, 0.11, '#26344d', -0.06, 0, 0).box(0.09, 0.3, 0.11, '#26344d', 0.06, 0, 0)
  m.soft(0.26, 0.34, 0.17, 0.06, color, 0, 0.29, 0)
  m.box(0.07, 0.28, 0.08, color, -0.17, 0.32, 0.03, { rx: -0.5 }).box(0.07, 0.28, 0.08, color, 0.17, 0.32, 0.03, { rx: -0.5 })
  m.add(new SphereGeometry(0.095, 12, 10), '#c98f68', { y: 0.72 })
  m.add(new SphereGeometry(0.115, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), hat, { y: 0.75 })
  return m
}

export function buildCrew(index: number, glow: Texture): CrewModel {
  const matte = new MeshLambertMaterial({ vertexColors: true })
  const group = new Group()
  group.add(van(CREW[index]).mesh(matte))

  const beam = new MeshBasicMaterial({ map: glow, color: '#ffe2a8', blending: AdditiveBlending, depthWrite: false, transparent: true, fog: false })
  const pool = new Mesh(new PlaneGeometry(2.6, 5).rotateX(-Math.PI / 2), beam)
  pool.position.set(0, 0.06, 2.7)
  const lamp = beam.clone()
  const front = new Mesh(new PlaneGeometry(1.5, 0.8), lamp)
  front.position.set(0, 0.42, 1.02)
  const tail = beam.clone()
  tail.color.set('#ff4a2e')
  const rear = new Mesh(new PlaneGeometry(1.3, 0.6).rotateY(Math.PI), tail)
  rear.position.set(0, 0.45, -1.02)
  group.add(pool, front, rear)

  const people = [0, 1].map((i) => {
    const g = new Group()
    g.add(person(CREW[index], i ? '#ffffff' : '#ffd84d').mesh(matte as Material))
    g.scale.setScalar(1.15)
    return g
  })

  return {
    van: group,
    people,
    lights(power) {
      beam.opacity = power * 0.55
      lamp.opacity = power * 0.9
      tail.opacity = power * 0.7
      pool.visible = front.visible = rear.visible = power > 0.01
    },
  }
}
