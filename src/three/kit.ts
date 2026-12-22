/** Small modelling helpers: build many simple shapes, then melt them into one mesh per material. */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Euler,
  Matrix4,
  Mesh,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type ColorRepresentation,
  type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export interface Placing {
  x?: number
  y?: number
  z?: number
  rx?: number
  ry?: number
  rz?: number
  scale?: number | [number, number, number]
  /** Darken towards the ground, the way real objects do where light cannot reach. */
  grounded?: boolean
}

const matrix = new Matrix4()
const turn = new Quaternion()
const euler = new Euler()

export class Mold {
  private parts: BufferGeometry[] = []

  add(shape: BufferGeometry, color: ColorRepresentation, p: Placing = {}): this {
    const g = shape.index ? shape.toNonIndexed() : shape.clone()
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    const s = p.scale ?? 1
    const scale = typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s)
    turn.setFromEuler(euler.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0))
    g.applyMatrix4(matrix.compose(new Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0), turn, scale))
    const c = new Color(color)
    const position = g.getAttribute('position')
    const colors = new Float32Array(position.count * 3)
    for (let i = 0; i < position.count; i++) {
      const low = p.grounded ? 0.72 + 0.28 * Math.min(1, Math.max(0, position.getY(i) / 1.6)) : 1
      colors.set([c.r * low, c.g * low, c.b * low], i * 3)
    }
    g.setAttribute('color', new BufferAttribute(colors, 3))
    this.parts.push(g)
    shape.dispose()
    return this
  }

  /** A box standing on y, centred on x and z. */
  box(w: number, h: number, d: number, color: ColorRepresentation, x = 0, y = 0, z = 0, more: Placing = {}): this {
    return this.add(new BoxGeometry(w, h, d), color, { x, y: y + h / 2, z, ...more })
  }

  /** The same with softened edges. */
  soft(w: number, h: number, d: number, r: number, color: ColorRepresentation, x = 0, y = 0, z = 0, more: Placing = {}): this {
    return this.add(new RoundedBoxGeometry(w, h, d, 3, r), color, { x, y: y + h / 2, z, ...more })
  }

  /** A cylinder standing on y. */
  rod(r: number, h: number, color: ColorRepresentation, x = 0, y = 0, z = 0, more: Placing = {}, sides = 12, top = r): this {
    return this.add(new CylinderGeometry(top, r, h, sides), color, { x, y: y + h / 2, z, ...more })
  }

  geometry(): BufferGeometry {
    const merged = mergeGeometries(this.parts) ?? new BufferGeometry()
    this.parts.forEach((p) => p.dispose())
    this.parts = []
    return merged
  }

  mesh(material: Material, shadow: { cast?: boolean; receive?: boolean } = { cast: true, receive: true }): Mesh {
    const m = new Mesh(this.geometry(), material)
    m.castShadow = !!shadow.cast
    m.receiveShadow = !!shadow.receive
    return m
  }
}

/** A texture drawn with the 2D canvas. */
export function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, anisotropy = 4): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = anisotropy
  return t
}

/** A soft round glow, white in the middle and clear at the rim. */
export const glowTexture = (size = 128): CanvasTexture =>
  painted(size, size, (c) => {
    const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.25, 'rgba(255,255,255,.45)')
    g.addColorStop(0.6, 'rgba(255,255,255,.1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, size, size)
  })

export { seeded } from './random.ts'

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v))
export const smooth = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t

/**
 * Moves an HTML label to a point on screen, centred on it and kept inside the picture.
 * `rise` is how much of its own height it sits above the point.
 */
export function pinLabel(el: HTMLElement, x: number, y: number, size: { w: number; h: number }, rise: number): void {
  const left = `clamp(6px, calc(${x.toFixed(1)}px - 50%), calc(${size.w - 6}px - 100%))`
  const top = `clamp(0px, calc(${y.toFixed(1)}px - ${rise * 100}%), calc(${size.h}px - 100%))`
  el.style.transform = `translate(${left}, ${top})`
}
