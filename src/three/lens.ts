/**
 * A camera lens for miniatures: sharp along one line, softer above and below it, a little darker at the rim.
 * Draws the scene once into a texture and blurs it in a single pass.
 */
import {
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  SRGBColorSpace,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type Scene,
  type WebGLRenderer,
} from 'three'

export interface Lens {
  /** Height of the sharp line on screen, 0 at the bottom and 1 at the top. */
  focus: (at: number) => void
  resize: (width: number, height: number) => void
  draw: (scene: Scene, camera: Camera) => void
  dispose: () => void
}

export function createLens(renderer: WebGLRenderer, blur = 0.0052): Lens {
  const target = new WebGLRenderTarget(4, 4, { samples: 4 })
  target.texture.colorSpace = SRGBColorSpace
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tScene: { value: target.texture },
      uSize: { value: new Vector2(4, 4) },
      uFocus: { value: 0.35 },
      uBlur: { value: blur },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tScene;
      uniform vec2 uSize;
      uniform float uFocus, uBlur;
      varying vec2 vUv;
      void main() {
        float away = abs(vUv.y - uFocus);
        float r = uBlur * smoothstep(0.16, 0.5, away) * uSize.y;
        vec4 sum = texture2D(tScene, vUv);
        if (r > 0.6) {
          for (int i = 1; i <= 18; i++) {
            float a = float(i) * 2.39996;
            sum += texture2D(tScene, vUv + vec2(cos(a), sin(a)) * sqrt(float(i) / 18.0) * r / uSize);
          }
          sum /= 19.0;
        }
        vec2 rim = vUv - 0.5;
        sum.rgb *= 1.0 - 0.22 * smoothstep(0.3, 0.95, dot(rim, rim) * 2.0);
        gl_FragColor = vec4(sum.rgb, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const screen = new Mesh(new PlaneGeometry(2, 2), material)
  screen.frustumCulled = false
  const eye = new OrthographicCamera()
  return {
    focus: (at) => {
      material.uniforms.uFocus.value = at
    },
    resize(width, height) {
      target.setSize(width, height)
      material.uniforms.uSize.value.set(width, height)
    },
    draw(scene, camera) {
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.render(screen, eye)
    },
    dispose() {
      target.dispose()
      material.dispose()
      screen.geometry.dispose()
    },
  }
}
