/** Tells which object lies under the pointer, or under a tap. */
import { Raycaster, Vector2, type Camera, type Object3D } from 'three'

export function createPicker(
  canvas: HTMLCanvasElement,
  camera: Camera,
  objects: () => Object3D[],
  /** `instance` tells which copy was hit when the object is drawn many times. */
  on: (hit: Object3D | null, x: number, y: number, instance?: number) => void,
): { dispose: () => void } {
  const ray = new Raycaster()
  const at = new Vector2()
  const find = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    const x = e.clientX - box.left
    const y = e.clientY - box.top
    at.set((x / box.width) * 2 - 1, 1 - (y / box.height) * 2)
    ray.setFromCamera(at, camera)
    const hit = ray.intersectObjects(objects(), false)[0]
    on(hit?.object ?? null, x, y, hit?.instanceId)
  }
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && !e.buttons) find(e)
  }
  const leave = () => on(null, 0, 0)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('click', find as EventListener)
  return {
    dispose() {
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('click', find as EventListener)
    },
  }
}
