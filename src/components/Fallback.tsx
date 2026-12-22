import type { SceneState } from '../three/useScene.ts'
import { url } from '../routes.ts'

/** A photo of the scene, for browsers that can't draw it. Nobody else downloads it. */
export function Fallback({ name, state }: { name: string; state: SceneState }) {
  const photo = <img className="fallback" src={url(`stills/${name}.webp`)} alt="" />
  return state === 'none' ? photo : <noscript>{photo}</noscript>
}
