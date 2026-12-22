/** Everything above and behind the town: sky, clouds, stars, hills and the far city. */
import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Texture,
} from 'three'
import { mix, seeded } from '../../three/kit.ts'
import type { Sky } from './sky.ts'

export interface Heavens {
  root: Group
  update: (hour: number, sky: Sky) => void
}

/** A mountain range as one strip, folded so that light and shade can run down its flanks. */
function range(seed: number, z: number, low: number, high: number, width: number): BufferGeometry {
  const rnd = seeded(seed)
  const folds = [0, 1, 2, 3, 4, 5].map((i) => ({ f: (1.6 + rnd() * 0.9) * 2.1 ** i, p: rnd() * 6.3, a: 0.52 ** i }))
  const steps = 420
  const crest = (t: number) => folds.reduce((s, w) => s + (1 - Math.abs(Math.sin(t * w.f * 3.14 + w.p))) * w.a, 0) / 1.95
  const position = new Float32Array((steps + 1) * 6)
  const tone = new Float32Array((steps + 1) * 4)
  const index: number[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const h = mix(low, high, crest(t))
    const slope = (crest(t + 0.004) - crest(t - 0.004)) * 6
    const x = (t - 0.5) * width
    position.set([x, -6, z, x, h, z], i * 6)
    // How far up the flank, and which way it faces.
    tone.set([0, slope, 1, slope], i * 4)
    if (i < steps) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('aTone', new BufferAttribute(tone, 2))
  g.setIndex(index)
  return g
}

export function buildHeavens(glow: Texture): Heavens {
  const root = new Group()
  const dome = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new Color() },
      uHorizon: { value: new Color() },
      uGlow: { value: new Color() },
      uRose: { value: new Color() },
      uSun: { value: new Color() },
      uSunFrom: { value: new Vector3() },
      uNight: { value: 0 },
      uHour: { value: 0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: `
      uniform vec3 uTop, uHorizon, uGlow, uRose, uSun, uSunFrom;
      uniform float uNight, uHour;
      varying vec3 vDir;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float clouds(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.7; a *= 0.5; }
        return v;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 c = mix(uHorizon, uTop, 1.0 - exp(-h * 11.0));
        float toward = max(dot(normalize(d.xz), normalize(uSunFrom.xz)), 0.0);
        c = mix(c, uRose, clamp(pow(toward, 1.7) * exp(-h * 12.0) * 0.98, 0.0, 1.0));
        c = mix(c, uGlow, clamp(pow(toward, 8.0) * exp(-h * 17.0) * 1.25, 0.0, 1.0));

        // Long thin clouds that catch the low sun.
        float az = atan(d.x, -d.z);
        vec2 p = vec2(az * 3.0 + uHour * 0.07, h * 21.0 + az * 0.6);
        float body = smoothstep(0.46, 0.8, clouds(p + vec2(0.0, uHour * 0.03)));
        float band = smoothstep(0.02, 0.07, h) * (1.0 - 0.8 * smoothstep(0.1, 0.3, h));
        vec3 lit = mix(uHorizon * 1.15 + 0.04, mix(uRose, uGlow, toward), clamp(0.2 + toward, 0.0, 1.0));
        lit = mix(lit, vec3(1.0), (1.0 - uNight) * 0.55);
        c = mix(c, lit, body * band * mix(0.55, 0.16 + 0.5 * toward, uNight));

        // The sun itself, when it is in the picture.
        float disc = max(dot(d, normalize(uSunFrom)), 0.0);
        c += uSun * (smoothstep(0.99972, 0.99982, disc) * 1.6 + pow(disc, 900.0) * 0.4 + pow(disc, 60.0) * 0.12) * (1.0 - uNight * 0.6);

        // Stars come out one by one.
        vec2 g = vec2(az, asin(clamp(d.y, -1.0, 1.0))) * 46.0;
        vec2 cell = floor(g);
        float s = hash(cell);
        vec2 at = fract(g) - 0.5 - (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.6;
        float star = smoothstep(0.05, 0.012, length(at)) * step(0.8, s) * smoothstep(0.12, 0.4, h);
        c += star * smoothstep(0.5 + 0.45 * fract(s * 91.0), 1.0, uNight) * (0.35 + 0.65 * fract(s * 53.0)) * (1.0 - body * band);

        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const sphere = new Mesh(new SphereGeometry(1, 48, 24), dome)
  sphere.frustumCulled = false
  sphere.renderOrder = -10
  root.add(sphere)

  const ranges = [
    { g: range(5, -260, 9, 33, 900), deep: 0.42 },
    { g: range(12, -215, 5, 21, 760), deep: 0.62 },
    { g: range(31, -176, 1, 11, 620), deep: 0.82 },
  ].map(({ g, deep }, i) => {
    const m = new ShaderMaterial({
      side: DoubleSide,
      uniforms: { uCrest: { value: new Color() }, uFoot: { value: new Color() }, uShade: { value: 0 } },
      vertexShader: `
        attribute vec2 aTone;
        varying vec2 vTone;
        void main() { vTone = aTone; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform vec3 uCrest, uFoot;
        uniform float uShade;
        varying vec2 vTone;
        void main() {
          vec3 c = mix(uFoot, uCrest, smoothstep(0.05, 0.95, vTone.x));
          c *= 1.0 + clamp(vTone.y * uShade, -0.12, 0.12) * vTone.x;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    })
    const mesh = new Mesh(g, m)
    mesh.renderOrder = -9 + i
    root.add(mesh)
    return { m, deep }
  })

  /* Blocks that run on to the foot of the hills, and their lights after dark. */
  const rnd = seeded(77)
  const spots: Matrix4[] = []
  for (let z = -56; z > -165; z -= 5 + rnd() * 2) {
    for (let x = -150; x < 150; x += 7 + rnd() * 7) {
      const tall = rnd() ** 4 * (Math.abs(x + 40) < 26 && z < -95 ? 19 : 5)
      const h = 1.6 + rnd() * 1.6 + tall
      spots.push(new Matrix4().makeScale(3.5 + rnd() * 4, h, 3 + rnd() * 2).setPosition(x, h / 2, z))
    }
  }
  const far = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial({ color: '#d9d8d4' }), spots.length)
  const tint = new Color()
  spots.forEach((m, i) => {
    far.setMatrixAt(i, m)
    far.setColorAt(i, tint.setHSL(0.08 + rnd() * 0.06, 0.12 + rnd() * 0.2, 0.72 + rnd() * 0.16))
  })
  root.add(far)

  const count = 900
  const at = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const z = -44 - rnd() ** 0.8 * 125
    at.set([(rnd() - 0.5) * (150 - z), 0.6 + rnd() * 2.6, z], i * 3)
    tint.set(rnd() < 0.8 ? '#ffc27a' : rnd() < 0.5 ? '#dfe9ff' : '#ff8d5c').multiplyScalar(0.45 + rnd() * 0.75)
    color.set([tint.r, tint.g, tint.b], i * 3)
  }
  const lightsShape = new BufferGeometry()
  lightsShape.setAttribute('position', new BufferAttribute(at, 3))
  lightsShape.setAttribute('color', new BufferAttribute(color, 3))
  const lit = new PointsMaterial({ size: 1.9, map: glow, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: 2 })
  const lights = new Points(lightsShape, lit)
  root.add(lights)

  const deepest = new Color()
  return {
    root,
    update(hour, sky) {
      const u = dome.uniforms
      u.uTop.value.copy(sky.top)
      u.uHorizon.value.copy(sky.horizon)
      u.uGlow.value.copy(sky.glow)
      u.uRose.value.copy(sky.rose)
      u.uSun.value.copy(sky.sun)
      u.uSunFrom.value.copy(sky.sunFrom)
      u.uNight.value = sky.night
      u.uHour.value = hour
      lit.opacity = sky.night
      lights.visible = sky.night > 0.01
      deepest.copy(sky.top).lerp(sky.below, 0.32 - sky.night * 0.12)
      for (const { m, deep } of ranges) {
        m.uniforms.uCrest.value.copy(sky.horizon).lerp(deepest, deep)
        m.uniforms.uFoot.value.copy(sky.horizon).lerp(deepest, deep * 0.45)
        m.uniforms.uShade.value = 0.1 * (1 - sky.night)
      }
    },
  }
}
