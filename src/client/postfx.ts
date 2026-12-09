import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'

// One full-screen pass: grade, vignette and a dither grain. Single texture
// fetch, so the whole pass costs a fraction of a millisecond at 1080p.
const gradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
  vertexShader: /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uTime;
varying vec2 vUv;
void main() {
  vec3 col = texture2D(tDiffuse, vUv).rgb;
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col, col * vec3(0.95, 1.0, 1.05), (1.0 - l) * 0.3);
  col = mix(col, col * vec3(1.04, 1.0, 0.96), l * 0.25);
  vec2 c = vUv - 0.5;
  float vig = 1.0 - smoothstep(0.15, 0.75, dot(c, c) * 2.0);
  col *= mix(0.8, 1.0, vig);
  float n = fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) * 0.01;
  gl_FragColor = vec4(col, 1.0);
}`,
}

export class PostFX {
  private readonly renderer: T.WebGLRenderer
  private readonly scene: T.Scene
  private readonly camera: T.Camera
  private readonly viewScene: T.Scene
  private readonly viewCamera: T.Camera
  private composer?: EffectComposer
  private viewPass?: RenderPass
  private bloom?: UnrealBloomPass
  private gradePass?: ShaderPass
  private enabled = false
  private width = 1
  private height = 1
  private window = 0
  private slow = 0

  constructor(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.Camera,
    viewScene: T.Scene,
    viewCamera: T.Camera,
  ) {
    this.renderer = renderer
    this.scene = scene
    this.camera = camera
    this.viewScene = viewScene
    this.viewCamera = viewCamera
    // The post chain is opt-in until it has been looked at on real hardware.
    // Without it the frame takes exactly the path the game always took.
    this.enabled = new URLSearchParams(location.search).get('post') === 'on'
  }

  setSize(width: number, height: number) {
    this.width = width
    this.height = height
    this.composer?.setSize(width, height)
  }

  // Nothing above allocates a render target: the half-float buffers, the MSAA
  // samples and the bloom mip chain only exist once someone asks for the chain.
  // A player without ?post=on therefore pays neither VRAM nor startup time.
  private build() {
    const target = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      samples: 4,
    })
    const composer = new EffectComposer(this.renderer, target)
    this.viewPass = new RenderPass(this.viewScene, this.viewCamera)
    this.viewPass.clear = false
    this.viewPass.clearDepth = true
    // The lit arena sits around 1.5 in the HDR buffer, so the threshold has to
    // clear that or every wall blooms and the frame turns into white fog.
    this.bloom = new UnrealBloomPass(new T.Vector2(1, 1), 0.28, 0.45, 2.1)
    this.gradePass = new ShaderPass(gradeShader)
    composer.addPass(new RenderPass(this.scene, this.camera))
    composer.addPass(this.viewPass)
    composer.addPass(this.bloom)
    composer.addPass(this.gradePass)
    composer.addPass(new OutputPass())
    composer.setSize(this.width, this.height)
    this.composer = composer
    return composer
  }

  render(dt: number, viewmodel: boolean) {
    if (this.enabled) {
      try {
        const composer = this.composer ?? this.build()
        this.viewPass!.enabled = viewmodel
        this.gradePass!.uniforms.uTime.value += dt
        composer.render(dt)
        // Keep the no-frame-drops promise: if the bloom chain cannot hold
        // 48 fps for two seconds straight, the scene carries on without it.
        if (this.bloom!.enabled) {
          this.window += dt
          if (dt > 0.021) this.slow += dt
          if (this.window >= 2) {
            if (this.slow > 1.2) this.bloom!.enabled = false
            this.window = 0
            this.slow = 0
          }
        }
        return
      } catch {
        // Anything wrong in the composer must never cost the arena.
        this.enabled = false
        this.composer = undefined
      }
    }
    this.renderer.autoClear = true
    this.renderer.render(this.scene, this.camera)
    if (viewmodel) {
      this.renderer.autoClear = false
      this.renderer.clearDepth()
      this.renderer.render(this.viewScene, this.viewCamera)
    }
  }
}
