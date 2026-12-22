/** Light and colour of the town for every minute between dawn and night. */
import { Color, Vector3 } from 'three'
import { clamp01, mix, smooth } from '../../three/kit.ts'

export interface Sky {
  top: Color
  horizon: Color
  /** Colour of the sky right around a low sun, and the softer one further out. */
  glow: Color
  rose: Color
  sun: Color
  sunPower: number
  sunFrom: Vector3
  above: Color
  below: Color
  fill: number
  /** 0 by day, 1 when every lamp and window is lit. */
  night: number
}

type Key = [hour: number, top: string, horizon: string, glow: string, rose: string, above: string, below: string, fill: number]

// prettier-ignore
const KEYS: Key[] = [
  [4.5,  '#0a1536', '#1d3063', '#1d3063', '#1d3063', '#3a57a8', '#1a2444', 1.1],
  [5.6,  '#0f2258', '#3f5597', '#e88a5a', '#8a5f94', '#5877c4', '#2b3358', 1.3],
  [6.2,  '#173573', '#6d80bd', '#ffae6b', '#d97f8c', '#7793d2', '#4a4460', 1.5],
  [6.9,  '#1f4f98', '#93abd4', '#ffc98a', '#f0a598', '#95b0e2', '#74686c', 1.6],
  [8.2,  '#2262b2', '#a9cdea', '#ffe3b8', '#c9d3e2', '#bdd7f7', '#9c9078', 1.65],
  [13,   '#1f66bd', '#a3d2f0', '#d9ecf5', '#b2d8f0', '#cfe6ff', '#b3a384', 1.7],
  [16,   '#2163b3', '#b4d3e6', '#ffe9bd', '#d3d8d8', '#c5dcf5', '#ab9674', 1.62],
  [17.3, '#235299', '#c9b8ae', '#ffbe74', '#e8a58c', '#a7b7df', '#96765f', 1.5],
  [18.2, '#1a3a7c', '#8d83a8', '#ff9150', '#d8707c', '#7388c4', '#574a60', 1.4],
  [19,   '#101f50', '#3d4f8a', '#d9694a', '#7a4f84', '#4866b4', '#27305a', 1.25],
  [21,   '#0a1433', '#1a2a57', '#1a2a57', '#1a2a57', '#3850a0', '#1a2444', 1.1],
]

const pick = KEYS.map(([hour, top, horizon, glow, rose, above, below, fill]) => ({
  hour,
  top: new Color(top),
  horizon: new Color(horizon),
  glow: new Color(glow),
  rose: new Color(rose),
  above: new Color(above),
  below: new Color(below),
  fill,
}))

const LOW = new Color('#ff8a4a')
const HIGH = new Color('#fff3df')

export function newSky(): Sky {
  return {
    top: new Color(),
    horizon: new Color(),
    glow: new Color(),
    rose: new Color(),
    sun: new Color(),
    sunPower: 0,
    sunFrom: new Vector3(),
    above: new Color(),
    below: new Color(),
    fill: 1,
    night: 0,
  }
}

/** Fills `sky` in with the light of a given hour. */
export function skyAt(hour: number, sky: Sky): Sky {
  let i = pick.findIndex((k) => k.hour > hour)
  if (i < 1) i = i === 0 ? 1 : pick.length - 1
  const a = pick[i - 1]
  const b = pick[i]
  const t = smooth(a.hour, b.hour, hour)
  sky.top.lerpColors(a.top, b.top, t)
  sky.horizon.lerpColors(a.horizon, b.horizon, t)
  sky.glow.lerpColors(a.glow, b.glow, t)
  sky.rose.lerpColors(a.rose, b.rose, t)
  sky.above.lerpColors(a.above, b.above, t)
  sky.below.lerpColors(a.below, b.below, t)
  sky.fill = mix(a.fill, b.fill, t)

  // Up behind the hills on the right, over the viewer's shoulder at noon, down behind the hills on the left.
  const day = clamp01((hour - 5.7) / (18.5 - 5.7))
  const height = Math.sin(day * Math.PI)
  const compass = mix(0.62, Math.PI * 2 - 0.62, smooth(0, 1, day) * 0.4 + day * 0.6)
  sky.sunFrom.set(Math.sin(compass), -0.02 + height * 1.3, -Math.cos(compass)).normalize()
  sky.sun.lerpColors(LOW, HIGH, smooth(0.04, 0.55, height))
  sky.sunPower = 3.4 * smooth(0.06, 0.45, height)
  sky.night = 1 - smooth(6.1, 7.4, hour) + smooth(17.4, 18.9, hour)
  return sky
}
