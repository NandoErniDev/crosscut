import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PostFX } from './postfx'
import {
  activeMap,
  boxes,
  setActiveMap,
  type MapId,
  type Vec3,
} from '../shared/world'
import { DEFAULT_MAP } from '../shared/maps'
import { EYE, WEAPONS, spray, weaponOrder, type Weapon } from '../shared/physics'
import { TEAM_COLORS } from '../shared/modes'
import type { GameEvent, Player } from '../shared/protocol'
type Piece = {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  c: number
  rx?: number
  ry?: number
  rz?: number
}
type Spark = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  life: number
  max: number
  r: number
  g: number
  b: number
}
const riflePieces = (): Piece[] => [
  { x: 0, y: 0, z: 0, w: 0.095, h: 0.12, d: 0.38, c: 0x283236 },
  { x: 0, y: 0.065, z: -0.04, w: 0.073, h: 0.035, d: 0.28, c: 0x39474a },
  { x: 0, y: -0.005, z: -0.32, w: 0.086, h: 0.09, d: 0.25, c: 0x936649 },
  { x: 0, y: 0.045, z: -0.37, w: 0.039, h: 0.035, d: 0.33, c: 0x283236 },
  { x: 0, y: 0.027, z: -0.59, w: 0.031, h: 0.04, d: 0.3, c: 0x283236 },
  { x: 0, y: 0.09, z: -0.65, w: 0.025, h: 0.1, d: 0.033, c: 0x283236 },
  { x: 0, y: 0.145, z: -0.66, w: 0.055, h: 0.02, d: 0.025, c: 0x283236 },
  { x: 0, y: -0.12, z: 0.07, w: 0.064, h: 0.18, d: 0.075, c: 0x675844, rx: -0.22 },
  { x: 0, y: -0.15, z: -0.115, w: 0.07, h: 0.24, d: 0.1, c: 0x283236, rx: -0.2 },
  { x: 0, y: -0.29, z: -0.08, w: 0.065, h: 0.09, d: 0.09, c: 0x344144, rx: -0.4 },
  { x: 0, y: -0.027, z: 0.3, w: 0.09, h: 0.14, d: 0.25, c: 0x936649 },
  { x: 0, y: -0.027, z: 0.44, w: 0.1, h: 0.15, d: 0.03, c: 0x263236 },
  { x: 0.043, y: 0.027, z: 0.05, w: 0.05, h: 0.018, d: 0.055, c: 0x59615d },
  { x: 0.025, y: -0.16, z: 0.11, w: 0.105, h: 0.1, d: 0.15, c: 0x333f3c, rx: 0.15 },
  { x: 0.035, y: -0.245, z: 0.24, w: 0.105, h: 0.12, d: 0.26, c: 0xb79b7a, rx: -0.4 },
  { x: -0.06, y: -0.08, z: -0.3, w: 0.105, h: 0.1, d: 0.16, c: 0x34443f },
  { x: -0.16, y: -0.19, z: -0.18, w: 0.11, h: 0.13, d: 0.35, c: 0xb79b7a, rx: -0.5 },
]
const sniperPieces = (): Piece[] => [
  { x: 0, y: 0, z: 0, w: 0.09, h: 0.11, d: 0.5, c: 0x2b3638 },
  { x: 0, y: -0.01, z: 0.38, w: 0.09, h: 0.14, d: 0.26, c: 0x8a6446 },
  { x: 0, y: -0.07, z: 0.5, w: 0.1, h: 0.16, d: 0.03, c: 0x263236 },
  { x: 0, y: 0.035, z: -0.55, w: 0.036, h: 0.036, d: 0.72, c: 0x4b5858 },
  { x: 0, y: 0.035, z: -0.94, w: 0.05, h: 0.05, d: 0.1, c: 0x283236 },
  { x: 0, y: 0.055, z: -0.12, w: 0.05, h: 0.05, d: 0.3, c: 0x353f40 },
  { x: 0, y: 0.1, z: -0.1, w: 0.07, h: 0.07, d: 0.28, c: 0x283236 },
  { x: 0, y: 0.1, z: -0.25, w: 0.075, h: 0.075, d: 0.03, c: 0x9ec6c0 },
  { x: 0, y: 0.1, z: 0.045, w: 0.075, h: 0.075, d: 0.03, c: 0x7a8f8c },
  { x: 0, y: 0.045, z: 0.02, w: 0.06, h: 0.05, d: 0.12, c: 0x3b4744 },
  { x: 0, y: -0.09, z: -0.02, w: 0.05, h: 0.12, d: 0.09, c: 0x283236, rx: 0.15 },
  { x: 0.03, y: -0.14, z: 0.14, w: 0.1, h: 0.1, d: 0.15, c: 0x333f3c, rx: 0.2 },
  { x: 0.045, y: -0.24, z: 0.3, w: 0.1, h: 0.12, d: 0.28, c: 0xb79b7a, rx: -0.45 },
  { x: -0.05, y: -0.06, z: -0.2, w: 0.1, h: 0.09, d: 0.14, c: 0x34443f },
  { x: -0.14, y: -0.16, z: -0.06, w: 0.1, h: 0.12, d: 0.32, c: 0xb79b7a, rx: -0.5 },
]
const minigunPieces = (): Piece[] => [
  { x: 0, y: 0, z: 0.02, w: 0.2, h: 0.2, d: 0.34, c: 0x3a4744 },
  { x: 0, y: 0.14, z: 0.05, w: 0.14, h: 0.06, d: 0.3, c: 0x2c3834 },
  { x: 0, y: -0.16, z: 0.02, w: 0.12, h: 0.08, d: 0.2, c: 0x2c3834 },
  { x: 0.15, y: -0.04, z: 0, w: 0.12, h: 0.2, d: 0.26, c: 0x34423f },
  { x: 0, y: 0, z: -0.22, w: 0.16, h: 0.16, d: 0.08, c: 0x232d2d },
  { x: 0.02, y: -0.2, z: 0.16, w: 0.1, h: 0.1, d: 0.16, c: 0x333f3c, rx: 0.2 },
  { x: 0.06, y: -0.31, z: 0.34, w: 0.1, h: 0.13, d: 0.28, c: 0xb79b7a, rx: -0.5 },
  { x: -0.12, y: -0.12, z: 0.16, w: 0.1, h: 0.1, d: 0.14, c: 0x34443f, rx: 0.2 },
  { x: -0.2, y: -0.22, z: 0.3, w: 0.1, h: 0.13, d: 0.28, c: 0xb79b7a, rx: -0.5 },
]
const minigunBarrels = (): Piece[] =>
  Array.from({ length: 6 }, (_, n) => {
    const angle = (n / 6) * Math.PI * 2
    return {
      x: Math.cos(angle) * 0.058,
      y: Math.sin(angle) * 0.058,
      z: -0.55,
      w: 0.038,
      h: 0.038,
      d: 0.7,
      c: 0x2a3434,
    }
  })
const rocketPieces = (): Piece[] => [
  { x: 0, y: 0, z: -0.05, w: 0.18, h: 0.18, d: 0.72, c: 0x3c4a3f },
  { x: 0, y: 0, z: -0.43, w: 0.2, h: 0.2, d: 0.06, c: 0x2b3230 },
  { x: 0, y: 0, z: 0.33, w: 0.2, h: 0.2, d: 0.06, c: 0x2b3230 },
  { x: 0.12, y: -0.02, z: 0.05, w: 0.08, h: 0.16, d: 0.1, c: 0x2f3a35 },
  { x: 0, y: 0.13, z: -0.06, w: 0.06, h: 0.07, d: 0.26, c: 0x232c2c },
  { x: 0, y: -0.13, z: 0.02, w: 0.06, h: 0.18, d: 0.08, c: 0x2f3a35, rx: 0.25 },
  { x: 0.02, y: -0.24, z: 0.22, w: 0.1, h: 0.1, d: 0.16, c: 0x333f3c, rx: 0.3 },
  { x: 0.07, y: -0.34, z: 0.42, w: 0.1, h: 0.13, d: 0.28, c: 0xb79b7a, rx: -0.55 },
  { x: -0.11, y: -0.2, z: 0.16, w: 0.1, h: 0.1, d: 0.14, c: 0x34443f, rx: 0.2 },
  { x: -0.2, y: -0.3, z: 0.34, w: 0.1, h: 0.13, d: 0.28, c: 0xb79b7a, rx: -0.5 },
]
const knifePieces = (): Piece[] => [
  { x: 0, y: -0.08, z: 0, w: 0.07, h: 0.07, d: 0.2, c: 0x34423f },
  { x: 0, y: -0.08, z: -0.12, w: 0.15, h: 0.035, d: 0.035, c: 0x707f7e },
  { x: 0, y: -0.06, z: -0.27, w: 0.035, h: 0.055, d: 0.27, c: 0xb5c5bc },
  { x: 0, y: -0.04, z: -0.44, w: 0.025, h: 0.028, d: 0.09, c: 0xdce4d8, rx: -0.12 },
  { x: 0.015, y: -0.12, z: 0.035, w: 0.12, h: 0.1, d: 0.15, c: 0x374740 },
  { x: 0.02, y: -0.23, z: 0.19, w: 0.12, h: 0.15, d: 0.26, c: 0xb79b7a, rx: -0.5 },
]
export class World {
  renderer: T.WebGLRenderer
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(85, 1, 0.06, 180)
  viewScene = new T.Scene()
  viewCamera = new T.PerspectiveCamera(63, 1, 0.02, 10)
  weapons = {} as Record<Weapon, T.Group>
  muzzles = {} as Record<Weapon, T.Vector3>
  barrels = new T.Group()
  flash!: T.Sprite
  flashLight!: T.PointLight
  currentWeapon: Weapon = 'rifle'
  players = new Map<
    string,
    { root: T.Group; legs: T.Group[]; arms: T.Group[]; shadow: T.Mesh }
  >()
  effects: { mesh: T.Object3D; life: number; velocity?: T.Vector3 }[] = []
  rockets: { mesh: T.Group; vx: number; vy: number; vz: number; life: number; trail: number }[] = []
  sparks: Spark[] = []
  sparkMax = 420
  nextSpark = 0
  sparkMesh!: T.Points
  tracerMax = 28
  nextTracer = 0
  tracerLife: number[] = []
  tracerMaxLife: number[] = []
  tracerColor: { r: number; g: number; b: number }[] = []
  tracerMesh!: T.LineSegments
  ring!: T.Mesh
  ringLife = 0
  boomLight!: T.PointLight
  dust!: T.Points
  worldMats = new Map<number, T.MeshStandardMaterial>()
  weaponMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.28,
    flatShading: true,
  })
  actorMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.74,
    metalness: 0.08,
    flatShading: true,
  })
  stoneSurface!: T.CanvasTexture
  woodSurface!: T.CanvasTexture
  glow!: T.CanvasTexture
  mapGroup = new T.Group()
  mapId: MapId = DEFAULT_MAP
  hemi!: T.HemisphereLight
  sun!: T.DirectionalLight
  fill!: T.DirectionalLight
  skyTexture?: T.CanvasTexture
  private mapMaterials: T.Material[] = []
  post!: PostFX
  kick = 0
  slash = 0
  reload = 0
  bob = 0
  landing = 0
  aim = 0
  lastY = 0
  wasGrounded = false
  fov = 85
  time = 0
  menu = true
  flashLife = 0
  barrelSpin = 0
  constructor(public canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    this.renderer.outputColorSpace = T.SRGBColorSpace
    this.renderer.toneMapping = T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.16
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.hemi = new T.HemisphereLight(0xdceefd, 0x9b7958, 2.6)
    this.sun = new T.DirectionalLight(0xffe3af, 3.1)
    this.sun.position.set(-28, 46, 23)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    Object.assign(this.sun.shadow.camera, {
      left: -40,
      right: 40,
      top: 40,
      bottom: -40,
      near: 1,
      far: 120,
    })
    // three does not refresh the shadow camera on its own. Without this line the
    // ortho box stays at the 10 m default and only the arena centre gets shadows.
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.shadow.bias = -0.0004
    this.sun.shadow.normalBias = 0.035
    this.fill = new T.DirectionalLight(0xa9d0c8, 0.5)
    this.fill.position.set(32, 17, -28)
    this.scene.add(this.hemi, this.sun, this.fill, this.mapGroup)
    this.glow = this.makeGlow()
    this.stoneSurface = this.makeSurface('stone')
    this.woodSurface = this.makeSurface('wood')
    this.loadMap(DEFAULT_MAP)
    this.buildEffects()
    this.buildDust()
    // This fill belongs to the view model. Adding it to the arena washed every
    // wall out to a flat pale beige.
    this.viewScene.add(new T.HemisphereLight(0xf0f5ff, 0x8d6955, 3))
    const light = new T.DirectionalLight(0xffe4bf, 4)
    light.position.set(-2, 4, 1)
    this.viewScene.add(light)
    this.buildWeapons()
    this.flashLight = new T.PointLight(0xffd8a0, 0, 3.4, 2)
    this.flashLight.position.set(0, 0.1, -0.9)
    this.viewScene.add(this.flashLight)
    this.post = new PostFX(
      this.renderer,
      this.scene,
      this.camera,
      this.viewScene,
      this.viewCamera,
    )
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }
  resize() {
    const w = innerWidth,
      h = innerHeight
    this.renderer.setSize(w, h, false)
    this.post?.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.viewCamera.aspect = w / h
    this.viewCamera.updateProjectionMatrix()
  }
  makeGlow() {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')!
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.38, 'rgba(255,255,255,0.55)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
    const texture = new T.CanvasTexture(c)
    texture.colorSpace = T.SRGBColorSpace
    return texture
  }
  // Subtle grayscale grime; multiplied by the material color and per-box shade.
  makeSurface(kind: 'stone' | 'wood') {
    const size = 256
    const c = document.createElement('canvas')
    c.width = c.height = size
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, size)
    for (let n = 0; n < 1400; n++) {
      ctx.globalAlpha = 0.03 + Math.random() * 0.09
      ctx.fillStyle = Math.random() > 0.4 ? '#4a4438' : '#fff6df'
      const r = 0.4 + Math.random() * (kind === 'stone' ? 2.6 : 1.4)
      ctx.beginPath()
      ctx.arc(Math.random() * size, Math.random() * size, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.strokeStyle = 'rgba(70,62,48,0.12)'
    ctx.lineWidth = 1
    if (kind === 'wood') {
      for (let n = 0; n < 22; n++) {
        const y = Math.random() * size
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.bezierCurveTo(70, y + 5, 170, y - 5, size, y + 2)
        ctx.stroke()
      }
    } else {
      for (let n = 0; n < 9; n++) {
        const x = Math.random() * size,
          y = Math.random() * size
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + (Math.random() - 0.5) * 40, y + Math.random() * 40)
        ctx.stroke()
      }
    }
    const texture = new T.CanvasTexture(c)
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy())
    return texture
  }
  loadMap(id: MapId) {
    setActiveMap(id)
    this.mapId = id
    this.clearMap()
    const theme = activeMap.theme
    this.skyTexture?.dispose()
    this.skyTexture = this.makeSky(theme.sky, theme.glow)
    this.scene.background = this.skyTexture
    this.scene.fog = new T.Fog(theme.fog.color, theme.fog.near, theme.fog.far)
    this.hemi.color.setHex(theme.hemi.sky)
    this.hemi.groundColor.setHex(theme.hemi.ground)
    this.hemi.intensity = theme.hemi.intensity
    this.sun.color.setHex(theme.sun.color)
    this.sun.intensity = theme.sun.intensity
    this.sun.position.set(...theme.sun.position)
    this.fill.color.setHex(theme.fill.color)
    this.fill.intensity = theme.fill.intensity
    this.tintAir()
    this.buildMap()
  }
  private tintAir() {
    if (!this.dust) return
    const material = this.dust.material as T.PointsMaterial
    const air: Record<string, [number, number, number]> = {
      shiro: [0xffffff, 0.8, 0.15],
      cinder: [0xff9858, 0.52, 0.1],
      skyhold: [0xffffff, 0.62, 0.12],
      neon: [0x9fe8ff, 0.46, 0.09],
      lagoon: [0xfff4d2, 0.36, 0.09],
      canyon: [0xffc08a, 0.4, 0.1],
      grove: [0xdcffae, 0.58, 0.1],
    }
    const [color, opacity, size] = air[this.mapId] ?? [0xfff1d4, 0.34, 0.09]
    material.color.setHex(color)
    material.opacity = opacity
    material.size = size
  }
  private clearMap() {
    for (const child of [...this.mapGroup.children]) {
      this.mapGroup.remove(child)
      child.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Line) o.geometry.dispose()
      })
    }
    for (const material of this.mapMaterials) material.dispose()
    this.mapMaterials = []
    // World materials are keyed by colour. A map can reuse a hex value for a
    // different material role, so never carry them into the next arena.
    for (const material of this.worldMats.values()) material.dispose()
    this.worldMats.clear()
  }
  makeSky(stops: [string, string, string, string], glowColor: string) {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 512
    const ctx = c.getContext('2d')!
    const g = ctx.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, stops[0])
    g.addColorStop(0.38, stops[1])
    g.addColorStop(0.58, stops[2])
    g.addColorStop(1, stops[3])
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1024, 512)
    const glow = ctx.createRadialGradient(300, 165, 0, 300, 165, 300)
    glow.addColorStop(0, glowColor)
    glow.addColorStop(0.22, glowColor)
    glow.addColorStop(1, 'rgba(255,226,172,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 1024, 512)
    const surround = activeMap.theme.surround,
      night = surround === 'cinder' || surround === 'neon'
    if (night) {
      for (let n = 0; n < 120; n++) {
        ctx.globalAlpha = 0.2 + Math.random() * 0.65
        ctx.fillStyle = n % 7 === 0 ? '#ffe4c8' : '#e7f3ff'
        const size = 0.6 + Math.random() * 1.5
        ctx.fillRect(Math.random() * 1024, 15 + Math.random() * 230, size, size)
      }
    }
    if (!night) {
      ctx.globalAlpha = 0.16
      for (let n = 0; n < 16; n++) {
        const x = Math.random() * 1024,
          y = 40 + Math.random() * 170,
          w = 90 + Math.random() * 210,
          h = 11 + Math.random() * 16
        ctx.fillStyle = '#fffaf0'
        // Draw each cloud on both sides of the seam so the panorama wraps.
        for (const dx of [-1024, 0, 1024]) {
          ctx.beginPath()
          ctx.ellipse(x + dx, y, w, h, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }
    ctx.globalAlpha = 1
    const texture = new T.CanvasTexture(c)
    texture.mapping = T.EquirectangularReflectionMapping
    texture.colorSpace = T.SRGBColorSpace
    return texture
  }
  buildMap() {
    const palette = activeMap.theme.palette
    const batches = new Map<number, T.BufferGeometry[]>()
    const add = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
      ry = 0,
    ) => {
      const g = new T.BoxGeometry(w, h, d)
      if (ry) g.rotateY(ry)
      g.translate(x, y, z)
      const shade = 0.9 + Math.random() * 0.14,
        count = g.attributes.position.count,
        values = new Float32Array(count * 3)
      for (let n = 0; n < count; n++) {
        values[n * 3] = shade
        values[n * 3 + 1] = shade
        values[n * 3 + 2] = shade
      }
      g.setAttribute('color', new T.Float32BufferAttribute(values, 3))
      if (!batches.has(color)) batches.set(color, [])
      batches.get(color)!.push(g)
    }
    for (const b of boxes) {
      add(b.x, b.y, b.z, b.w, b.h, b.d, palette[b.material])
      if (b.material === 'stone' && b.h > 2) {
        add(
          b.x,
          b.y + b.h / 2 + 0.08,
          b.z,
          b.w + 0.15,
          0.16,
          b.d + 0.15,
          palette.trim,
        )
      }
    }
    if (activeMap.id === 'quarry') {
    // Fine masonry lines, grouped into a handful of draw calls.
    for (let z = -21; z < 23; z += 2)
      for (const x of [-23.98, 23.98]) {
        add(x, 1.6, z, 0.015, 0.025, 1.96, 0x9e8e77)
        add(x, 3.2, z, 0.015, 0.025, 1.96, 0x9e8e77)
        add(x, 2.4, z, 0.018, 1.55, 0.025, 0xab9679)
      }
    for (let z = -20; z < 23; z += 4)
      for (let x = -22; x < 24; x += 4) {
        add(x, 0.006, z, 3.98, 0.008, 0.025, 0xbca487)
        add(x, 0.008, z, 0.025, 0.008, 3.98, 0xbca487)
      }
    // Teal shutters and inset workshop windows.
    for (const [x, z] of [
      [-19.5, -7.47],
      [-10.4, -7.47],
      [11, 10.53],
      [19, 10.53],
    ]) {
      add(x, 2.1, z, 2.7, 3.8, 0.1, 0x304b4d)
      for (let n = 0; n < 9; n++)
        add(x, 0.5 + n * 0.4, z + 0.08, 2.6, 0.3, 0.12, 0x547c76)
      add(x, 4.2, z, 3.2, 0.22, 0.45, 0xead2a8)
    }
    for (const x of [-21, -18, -12, -9]) {
      add(x, 3, -5.4, 0.22, 6, 0.22, 0x77654e)
      add(x, 5.9, -4.8, 0.3, 0.3, 6, 0x77654e)
    }
    for (let x = -21.5; x < -8; x += 0.65)
      add(x, 6, -5.2, 0.22, 0.18, 5.6, 0xb9a581)
    }
    // Container corrugation on every tall accent block.
    for (const b of boxes.filter((b) => b.material === 'teal' && b.h > 2)) {
      if (b.w > b.d) {
        for (let x = b.x - b.w / 2 + 0.2; x < b.x + b.w / 2; x += 0.35)
          add(x, b.y, b.z + b.d / 2 + 0.03, 0.08, b.h * 0.92, 0.1, palette.dark)
      } else {
        for (let z = b.z - b.d / 2 + 0.2; z < b.z + b.d / 2; z += 0.35)
          add(b.x + b.w / 2 + 0.03, b.y, z, 0.1, b.h * 0.92, 0.08, palette.dark)
      }
    }
    // Crate battens and dark metal straps.
    for (const b of boxes.filter((b) => b.material === 'wood')) {
      for (let h = -b.h / 2 + 0.1; h < b.h / 2; h += 0.3)
        add(b.x, b.y + h, b.z + b.d / 2 + 0.01, b.w, 0.018, 0.025, 0x71583f)
      for (const x of [-0.35, 0.35])
        add(b.x + x * b.w, b.y, b.z + b.d / 2 + 0.03, 0.1, b.h, 0.05, 0x3b4744)
    }
    // Roof skylights, drainage, painted lane marks and low stone kerbs.
    if (activeMap.id === 'quarry') {
      for (const x of [11, 14, 17, 20])
        add(x, 7.68, 5, 1.6, 0.1, 7.3, 0x678785)
      for (let z = -21; z < 22; z += 3)
        add(6.5, 0.015, z, 0.13, 0.015, 1.3, 0xe7d7b8)
      for (let z = -18; z < 22; z += 1.1)
        add(-22.7, 0.08, z, 0.5, 0.16, 0.9, 0xd2bd9c)
      add(3.4, 6.8, -2.74, 0.65, 0.7, 0.06, 0x386460)
      add(3.4, 6.8, -2.78, 0.08, 0.45, 0.02, 0xe3ceaa)
    }
    if (activeMap.id === 'foundry') {
      for (let z = -18; z <= 18; z += 4)
        add(0, 0.02, z, 46, 0.015, 0.12, palette.trim)
      add(-14, 2.3, -8.46, 5, 1.2, 0.08, 0xff9254)
      add(-9.46, 2.4, -12, 0.08, 1.1, 3.6, 0xff9254)
      for (const x of [-18, 0, 18]) {
        add(x, 7.3, -17, 0.18, 0.18, 14, palette.dark)
        add(x, 7.3, 17, 0.18, 0.18, 14, palette.dark)
      }
      for (const [x, z] of [
        [-10, -5],
        [10, 5],
        [-5, 18],
        [12, -18],
      ])
        add(x, 7.2, z, 0.5, 0.12, 0.5, 0xffd8a0)
      add(0, 5.04, 8.9, 30, 0.08, 0.08, palette.trim)
    }
    if (activeMap.id === 'ridge') {
      add(-1.2, 3.2, 1.04, 1.2, 2.4, 0.06, palette.dark)
      add(1.3, 3.8, 1.04, 0.9, 1.1, 0.06, palette.dark)
      add(3.04, 2.4, -2, 0.08, 2.2, 1.6, palette.dark)
      add(-17, 3.85, -14, 0.22, 0.22, 7.4, palette.wood, 0.15)
      add(16, 3.45, 14, 0.2, 0.2, 6, palette.wood, -0.1)
      for (const [x, z] of [
        [-17, 3.82],
        [-6, 0.78],
        [13, 0.72],
        [16, 3.4],
      ])
        add(x, 0.1, z, 5, 0.02, 0.08, 0x9c7a58)
    }
    if (activeMap.id === 'shiro') {
      // Paper windows, snow on the eaves and a line of lanterns.
      for (const [x, z, w, d] of [[-2.55, 0, 0.05, 3], [2.55, 0, 0.05, 3], [0, -2.55, 3, 0.05]]) {
        add(x, 4.25, z, w, 2.6, d, 0xffd59a)
        add(x, 5.6, z, w * 1.1, 0.16, d * 1.1, 0x5b3b2d)
        add(x, 2.9, z, w * 1.1, 0.16, d * 1.1, 0x5b3b2d)
      }
      for (const x of [-5.2, -3, 3, 5.2]) add(x, 2.3, 0, 0.8, 0.12, 12.4, 0xf5f2e9)
      for (let n = 0; n < 22; n++) {
        const a = n * 2.399, r = 12 + (n % 5) * 3.2
        add(Math.sin(a) * r, 0.06, Math.cos(a) * r, 2.4 + (n % 3), 0.08, 1.2, 0xffffff)
      }
      for (const [x, z] of [[-23, 14], [22, 15], [-23, -8], [20, 7]]) {
        add(x, 2.2, z, 0.9, 0.14, 0.9, 0xffe2ae)
        add(x, 2.75, z, 0.12, 0.7, 0.12, 0xd9ae58)
      }
    }
    if (activeMap.id === 'cinder') {
      // A lava fall on the north wall, with a dark arch around it.
      for (let n = 0; n < 9; n++) {
        const h = 0.5 + n * 0.55
        add(0, h, -22.85, 3.2 - n * 0.18, 0.52, 0.12, n % 3 === 0 ? 0xffd08a : 0xff5a1f)
      }
      add(0, 3.2, -22.9, 5.6, 6.6, 0.2, 0x191617)
      for (const [x, z, w, d] of [[-6, 8, 9, 0.16], [5, -6, 7, 0.16], [-9, -16, 0.16, 8], [10, 13, 0.16, 7]]) {
        add(x, 0.035, z, w, 0.05, d, 0xff6a24)
      }
      for (const [x, z] of [[-12, 5], [8, 14], [-4, -18], [14, -3]]) add(x, 0.05, z, 2.2, 0.06, 2.2, 0xffc06a)
      for (const [x, z] of [[-18, 8], [17, -9], [-10, -6], [9, 7]]) add(x, 6.2, z, 0.14, 0.9, 0.14, 0xffc46b)
    }
    if (activeMap.id === 'skyhold') {
      // Gold inlay, banners and small floating rocks under the main islands.
      for (const x of [-12, 12]) {
        add(x, 5.4, 0, 3.2, 0.08, 0.14, 0xf0d18a)
        for (const z of [-2.2, 2.2]) add(x, 4.6, z, 0.12, 1.8, 0.12, 0xf0d18a)
        add(x, 2.95, 3.4, 1.1, 2.4, 0.1, 0x7daebd)
      }
      for (const [x, z, y] of [[-14, 2, -1.6], [14, -2, -1.6], [0, 14, -0.7], [0, -12, -0.8]]) add(x, y, z, 4, 1.6, 3.4, 0x9eb1b5)
      for (let n = 0; n < 16; n++) {
        const a = n * 1.7, r = 16 + (n % 4) * 3
        add(Math.sin(a) * r, 8 + (n % 3) * 2.4, Math.cos(a) * r, 4, 1.1, 2.4, 0xf7f2df)
      }
      for (const [x, z] of [[-24, 18], [22, -16], [-20, -20], [19, 20]]) add(x, 3.2, z, 0.12, 4, 0.12, 0xf0d18a)
    }
    if (activeMap.id === 'neon') {
      // Lit windows, signs and lane strips make the night district readable.
      for (let y = 1.2; y < 4.2; y += 1.1)
        for (let z = 3.8; z < 12; z += 1.6) add(-24.05, y, z, 0.06, 0.42, 0.8, y % 2 ? 0xff4f8b : 0x2de2ff)
      for (let y = 1.4; y < 6.1; y += 1.2)
        for (let z = -11.6; z < -2.4; z += 1.5) add(24.05, y, z, 0.06, 0.5, 0.7, y % 2 ? 0x2de2ff : 0xffcc66)
      for (const [x, z, c] of [[-18, 2.85, 0xff4f8b], [18, -2.15, 0x2de2ff], [-13, 8.25, 0xffcc66], [13, -7.15, 0xff4f8b]])
        add(x, 3.9, z, 4.4, 0.16, 0.1, c)
      for (const x of [-9, 0, 9]) add(x, 0.04, 0, 0.18, 0.08, 36, 0x2de2ff)
      for (const [x, z] of [[-20, 19], [20, -19], [-21, -18], [21, 18]]) {
        add(x, 1.4, z, 0.16, 2.8, 0.16, 0x111324)
        add(x, 2.85, z, 0.8, 0.12, 0.8, 0xffcc66)
      }
      for (const [x, z] of [[-24, 8], [24, -7]]) add(x, 4.2, z, 0.14, 2.4, 0.14, 0xff4f8b)
    }
    if (activeMap.id === 'lagoon') {
      // Turquoise ripples, white foam and the lighthouse lamp.
      for (let n = 0; n < 24; n++) {
        const x = -11 + (n % 8) * 3.1, z = -14 + Math.floor(n / 8) * 3.4
        add(x, 0.1, z, 2.1, 0.03, 0.1, 0xd5ffff)
      }
      for (const x of [-9, 8]) add(x, 0.1, 6, 0.12, 0.04, 6, 0xffffff)
      add(18, 10.25, -14, 3.4, 0.18, 3.4, 0xffe6a6)
      add(18, 10.5, -14, 1.1, 0.6, 1.1, 0xfff6d2)
      for (const [x, z] of [[-1.6, 2], [1.6, 6], [-1.6, 10], [1.6, 14], [-1.6, 18]]) add(x, 1.05, z, 0.22, 0.2, 0.22, 0xffd9a0)
      for (const [x, z] of [[-23, 18], [23, 19], [-24, -20], [13, 20]]) add(x, 5.35, z, 3.4, 0.12, 1.2, 0x2b8d88)
    }
    if (activeMap.id === 'canyon') {
      // Horizontal strata and rope lines give the mesas their scale.
      for (const y of [0.8, 1.5, 2.2, 2.9, 3.6, 4.3]) for (const x of [-20, 20]) add(x, y, x < 0 ? 14 : -14, 10.2, 0.1, 10.2, y % 2 ? 0xe0a06d : 0xa65b3e)
      for (const x of [-7, 7]) for (const y of [1.1, 2.1, 3.1, 4.1]) add(x, y, 0, 4.2, 0.1, 4.2, y % 2 ? 0xe0a06d : 0x9c5138)
      for (const [x1, x2, z] of [[-9, 9, 0], [-8, 8, -13]]) for (const y of [4.95, 5.2]) add((x1 + x2) / 2, y, z, 18, 0.04, 0.04, 0xffd7a8)
      for (const [x, z] of [[-24, 12], [24, -12], [-24, -16], [24, 16]]) add(x, 1.2, z, 0.3, 2.4, 0.3, 0x7a4a2e)
    }
    if (activeMap.id === 'grove') {
      // Layered leaf clusters, hanging vines and tiny warm lights.
      for (const [x, z] of [[-16, 10], [10, 10], [16, -10], [-10, -10]]) {
        add(x, 5.55, z, 8.5, 0.5, 8.5, 0x4f7351)
        add(x, 7.95, z, 5.5, 0.4, 5.5, 0x5f855e)
        for (let n = 0; n < 7; n++) {
          const a = n * 0.9, r = 3.2 + (n % 3)
          add(x + Math.sin(a) * r, 4.9 + (n % 2) * 0.7, z + Math.cos(a) * r, 2.2, 0.24, 1.2, 0x6e9866)
        }
        for (const [dx, dz] of [[-2.4, 3.2], [2.4, -3.2]]) add(x + dx, 3.5, z + dz, 0.1, 3.2, 0.1, 0x8abf68)
      }
      for (let n = 0; n < 24; n++) {
        const a = n * 2.1, r = 5 + (n % 6) * 2.3
        add(Math.sin(a) * r, 0.75 + (n % 3) * 0.55, Math.cos(a) * r, 0.16, 0.16, 0.16, 0xffe38a)
      }
      for (const [x, z] of [[-22, 18], [22, 20], [-20, -20], [20, -20]]) add(x, 1.0, z, 1.2, 0.12, 1.2, 0xd8c27a)
    }
    // Distinct silhouettes surround each arena instead of an empty horizon.
    const surround = activeMap.theme.surround
    for (let i = 0; i < 32; i++) {
      const angle = (i / 32) * Math.PI * 2,
        x = Math.sin(angle),
        z = Math.cos(angle)
      if (surround === 'foundry') {
        const r = 47 + Math.sin(i * 4.3) * 6,
          h = 13 + Math.sin(i * 2.7) * 7
        add(x * r, h / 2 - 1, z * r, 7, h, 7, i % 2 === 0 ? 0x3b484e : 0x654a3c, angle * 0.8)
      } else if (surround === 'ridge') {
        const r = 54 + Math.sin(i * 5) * 8,
          h = 5 + Math.sin(i * 3.1) * 4
        add(x * r, h / 2 - 1, z * r, 22, h, 15, i % 3 === 0 ? 0xa8714c : 0xc08a5a, angle * 0.5)
      } else if (surround === 'shiro') {
        const r = 52 + Math.sin(i * 4.6) * 7,
          h = 6 + Math.sin(i * 3.4) * 4
        add(x * r, h / 2 - 1, z * r, 21, h, 15, i % 3 === 0 ? 0xd7e2e2 : 0xe8efec, angle * 0.35)
        if (i % 4 === 0) add(x * (r - 3), 3.4, z * (r - 3), 1.3, 6.8, 1.3, 0x7d2c27, angle)
      } else if (surround === 'cinder') {
        const r = 45 + Math.sin(i * 5.1) * 5,
          h = 13 + Math.sin(i * 2.8) * 8
        add(x * r, h / 2 - 1, z * r, 8, h, 8, i % 2 === 0 ? 0x211c1d : 0x382b2b, angle * 0.9)
        add(x * (r - 3.8), h * 0.7, z * (r - 3.8), 1.1, 0.5, 1.1, 0xff5a1f, angle)
      } else if (surround === 'skyhold') {
        const r = 54 + Math.sin(i * 5.4) * 8,
          y = 7 + Math.sin(i * 2.5) * 7,
          h = 2.5 + Math.sin(i * 4.1) * 1.4
        add(x * r, y, z * r, 14, h, 10, i % 3 === 0 ? 0xd7e6ec : 0xeaf2f4, angle * 0.45)
        add(x * (r + 2), y - h / 2 - 2, z * (r + 2), 6, 4, 5, 0x899fa6, angle * 0.7)
      } else if (surround === 'neon') {
        const r = 45 + Math.sin(i * 4.7) * 6,
          h = 16 + Math.sin(i * 2.6) * 10
        add(x * r, h / 2 - 1, z * r, 8, h, 8, i % 3 === 0 ? 0x1a1d33 : 0x24233c, angle * 0.7)
        add(x * (r - 4), h * 0.65, z * (r - 4), 0.22, h * 0.55, 0.22, i % 2 ? 0x2de2ff : 0xff4f8b, angle)
      } else if (surround === 'lagoon') {
        const r = 51 + Math.sin(i * 5.2) * 6,
          h = 5 + Math.sin(i * 3.6) * 4
        add(x * r, h / 2 - 1, z * r, 19, h, 12, i % 3 === 0 ? 0xb4a173 : 0x8f9b72, angle * 0.5)
      } else if (surround === 'canyon') {
        const r = 52 + Math.sin(i * 4.4) * 7,
          h = 6 + Math.sin(i * 3.2) * 5
        add(x * r, h / 2 - 1, z * r, 21, h, 14, i % 3 === 0 ? 0xa65b3e : 0xc77a4b, angle * 0.4)
        add(x * (r - 5), h * 0.55, z * (r - 5), 10, 0.25, 7, 0xe0a06d, angle * 0.4)
      } else if (surround === 'grove') {
        const r = 50 + Math.sin(i * 5.6) * 6,
          h = 9 + Math.sin(i * 3.8) * 4
        add(x * r, h / 2 - 1, z * r, 2.8, h, 2.8, 0x4e3a29, angle)
        add(x * r, h + 1.5, z * r, 13, 4.5, 12, i % 3 === 0 ? 0x3d6048 : 0x4f7351, angle * 0.6)
      } else {
        const r = 51 + Math.sin(i * 5) * 7,
          h = 9 + Math.sin(i * 3.2) * 5
        add(x * r, h / 2 - 1, z * r, 14, h, 13, i % 3 === 0 ? 0x9ca59b : 0xbaac95, angle * 0.6)
      }
    }
    add(0, -1.5, 0, 180, 1, 180, activeMap.theme.ground)
    // Sparse desert plants, steel lamps, ochre cables.
    for (const [x, z] of activeMap.plants) {
      add(x, 0.4, z, 1.2, 0.8, 1.2, 0x9d7355)
      for (let n = 0; n < 5; n++)
        add(
          x + Math.sin(n) * 0.22,
          1.2 + Math.cos(n) * 0.1,
          z + Math.cos(n) * 0.22,
          0.2,
          1.5,
          0.2,
          0x677b58,
          n,
        )
    }
    for (const [color, geoms] of batches) {
      const merged = mergeGeometries(geoms)
      if (!merged) continue
      const mesh = new T.Mesh(merged, this.worldMaterial(color))
      mesh.castShadow = true
      mesh.receiveShadow = true
      this.mapGroup.add(mesh)
      for (const g of geoms) g.dispose()
    }
    if (activeMap.id === 'cinder') {
      // Two warm lights lift the basalt out of pure black around the vent.
      const vent = new T.PointLight(0xff6a24, 55, 32, 2)
      vent.position.set(0, 4.6, 0)
      const forge = new T.PointLight(0xff8a3f, 35, 22, 2)
      forge.position.set(-18, 4.2, 8)
      this.mapGroup.add(vent, forge)
    }
    if (activeMap.id === 'quarry') {
      const wire = new T.Line(
        new T.BufferGeometry().setFromPoints(
          Array.from(
            { length: 30 },
            (_, i) =>
              new T.Vector3(
                -21 + i * 1.5,
                8 - Math.sin((i / 29) * Math.PI) * 2,
                -5,
              ),
          ),
        ),
        new T.LineBasicMaterial({ color: 0x474944 }),
      )
      this.mapGroup.add(wire)
      this.mapMaterials.push(wire.material)
      // Three angular fabric shades add a distinct silhouette.
      const sail = new T.BufferGeometry()
      sail.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [-21, 6.2, -7, -8, 6.2, -7, -19, 6.1, -2],
          3,
        ),
      )
      sail.computeVertexNormals()
      const fabric = new T.Mesh(
        sail,
        new T.MeshStandardMaterial({
          color: 0xd1af78,
          side: T.DoubleSide,
          roughness: 1,
        }),
      )
      fabric.castShadow = true
      this.mapGroup.add(fabric)
      this.mapMaterials.push(fabric.material)
    }
  }
  worldMaterial(color: number) {
    const existing = this.worldMats.get(color)
    if (existing) return existing
    const palette = activeMap.theme.palette,
      smooth =
        color === palette.snow ||
        color === palette.ice ||
        color === palette.lava ||
        color === palette.neon,
      glow = color === palette.lava || color === palette.neon
    const material = new T.MeshStandardMaterial({
      color,
      map: smooth
        ? null
        : color === palette.wood
          ? this.woodSurface
          : this.stoneSurface,
      vertexColors: true,
      roughness: color === palette.ice ? 0.42 : color === palette.snow ? 0.8 : 0.92,
      metalness:
        color === palette.ice
          ? 0.12
          : color === palette.gold
            ? 0.32
            : color === palette.teal
              ? 0.16
              : 0,
      emissive: glow ? color : 0x000000,
      emissiveIntensity:
        color === palette.lava ? 0.8 : color === palette.neon ? 0.55 : 0,
      flatShading: true,
    })
    this.worldMats.set(color, material)
    return material
  }
  buildEffects() {
    const positions = new Float32Array(this.sparkMax * 3),
      shade = new Float32Array(this.sparkMax * 3)
    for (let n = 0; n < this.sparkMax; n++) {
      positions[n * 3 + 1] = -999
      this.sparks.push({
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        max: 1,
        r: 0,
        g: 0,
        b: 0,
      })
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
    geometry.setAttribute('color', new T.BufferAttribute(shade, 3))
    this.sparkMesh = new T.Points(
      geometry,
      new T.PointsMaterial({
        size: 0.14,
        map: this.glow,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        sizeAttenuation: true,
      }),
    )
    this.sparkMesh.frustumCulled = false
    this.scene.add(this.sparkMesh)
    const linePositions = new Float32Array(this.tracerMax * 6),
      lineColors = new Float32Array(this.tracerMax * 6)
    const lineGeometry = new T.BufferGeometry()
    lineGeometry.setAttribute('position', new T.BufferAttribute(linePositions, 3))
    lineGeometry.setAttribute('color', new T.BufferAttribute(lineColors, 3))
    this.tracerMesh = new T.LineSegments(
      lineGeometry,
      new T.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    this.tracerMesh.frustumCulled = false
    this.scene.add(this.tracerMesh)
    for (let n = 0; n < this.tracerMax; n++) {
      this.tracerLife.push(0)
      this.tracerMaxLife.push(1)
      this.tracerColor.push({ r: 0, g: 0, b: 0 })
    }
    this.ring = new T.Mesh(
      new T.RingGeometry(0.55, 0.8, 40),
      new T.MeshBasicMaterial({
        color: 0xffc27a,
        transparent: true,
        opacity: 0,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
    this.ring.rotation.x = -Math.PI / 2
    this.ring.visible = false
    this.scene.add(this.ring)
    this.boomLight = new T.PointLight(0xffa45e, 0, 26, 2)
    this.boomLight.position.set(0, -40, 0)
    this.scene.add(this.boomLight)
  }
  buildDust() {
    const count = 260,
      positions = new Float32Array(count * 3)
    for (let n = 0; n < count; n++) {
      positions[n * 3] = -26 + Math.random() * 52
      positions[n * 3 + 1] = 0.2 + Math.random() * 7
      positions[n * 3 + 2] = -24 + Math.random() * 48
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
    this.dust = new T.Points(
      geometry,
      new T.PointsMaterial({
        size: 0.09,
        map: this.glow,
        color: 0xfff1d4,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: T.AdditiveBlending,
        sizeAttenuation: true,
      }),
    )
    this.dust.frustumCulled = false
    this.scene.add(this.dust)
  }
  assemble(pieces: Piece[], material: T.Material) {
    const geoms: T.BufferGeometry[] = []
    for (const p of pieces) {
      const g = new T.BoxGeometry(p.w, p.h, p.d)
      if (p.rx || p.ry || p.rz) {
        const m = new T.Matrix4().makeRotationFromEuler(
          new T.Euler(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0),
        )
        m.setPosition(p.x, p.y, p.z)
        g.applyMatrix4(m)
      } else g.translate(p.x, p.y, p.z)
      const color = new T.Color(p.c),
        count = g.attributes.position.count,
        values = new Float32Array(count * 3)
      for (let n = 0; n < count; n++) {
        values[n * 3] = color.r
        values[n * 3 + 1] = color.g
        values[n * 3 + 2] = color.b
      }
      g.setAttribute('color', new T.Float32BufferAttribute(values, 3))
      geoms.push(g)
    }
    const merged = mergeGeometries(geoms)
    for (const g of geoms) g.dispose()
    return new T.Mesh(merged ?? new T.BoxGeometry(0.1, 0.1, 0.1), material)
  }
  buildWeapons() {
    const make = (pieces: Piece[]) => {
      const group = new T.Group()
      group.add(this.assemble(pieces, this.weaponMat))
      this.viewScene.add(group)
      group.visible = false
      return group
    }
    this.weapons = {
      rifle: make(riflePieces()),
      sniper: make(sniperPieces()),
      minigun: make(minigunPieces()),
      rocket: make(rocketPieces()),
      knife: make(knifePieces()),
    }
    this.barrels = new T.Group()
    this.barrels.add(this.assemble(minigunBarrels(), this.weaponMat))
    this.barrels.position.set(0, 0.02, 0)
    this.weapons.minigun.add(this.barrels)
    this.muzzles = {
      rifle: new T.Vector3(0, 0.045, -0.76),
      sniper: new T.Vector3(0, 0.035, -1.02),
      minigun: new T.Vector3(0, 0, -0.92),
      rocket: new T.Vector3(0, 0, -0.47),
      knife: new T.Vector3(0, -0.08, -0.3),
    }
    this.flash = new T.Sprite(
      new T.SpriteMaterial({
        map: this.glow,
        color: 0xffd9a0,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    )
    this.flash.visible = false
    this.flash.scale.setScalar(0.42)
    this.weapons.rifle.add(this.flash)
    this.flash.position.copy(this.muzzles.rifle)
    this.weapons.rifle.visible = true
  }
  actor(p: Player) {
    const root = new T.Group(),
      seed = [...p.id].reduce((n, c) => n + c.charCodeAt(0), 0),
      accent =
        p.team === 0
          ? TEAM_COLORS[0]
          : p.team === 1
            ? TEAM_COLORS[1]
            : [0x4d7a72, 0x6b5d4a, 0x586b50, 0x5f566d, 0x6f684d][seed % 5]
    const torso = this.assemble(
      [
        { x: 0, y: 1.04, z: 0, w: 0.58, h: 0.52, d: 0.32, c: accent },
        { x: 0, y: 1.05, z: -0.18, w: 0.46, h: 0.34, d: 0.075, c: 0x263c3c },
        { x: -0.15, y: 1.03, z: -0.24, w: 0.12, h: 0.19, d: 0.08, c: 0x607f71 },
        { x: 0, y: 1.03, z: -0.24, w: 0.12, h: 0.19, d: 0.08, c: 0x607f71 },
        { x: 0.15, y: 1.03, z: -0.24, w: 0.12, h: 0.19, d: 0.08, c: 0x607f71 },
        { x: 0, y: 1.47, z: 0, w: 0.36, h: 0.35, d: 0.33, c: 0xb79b7a },
        { x: 0, y: 1.66, z: 0, w: 0.43, h: 0.14, d: 0.4, c: 0x3a5350 },
        { x: 0, y: 1.58, z: -0.23, w: 0.45, h: 0.04, d: 0.09, c: 0x3a5350 },
        { x: 0, y: 1.52, z: -0.18, w: 0.34, h: 0.09, d: 0.04, c: 0x263536 },
        { x: 0.3, y: 1.17, z: 0, w: 0.08, h: 0.15, d: 0.2, c: 0xd6a364 },
        { x: -0.3, y: 1.17, z: 0, w: 0.08, h: 0.15, d: 0.2, c: 0xd6a364 },
        { x: 0, y: 1.02, z: 0.19, w: 0.4, h: 0.34, d: 0.1, c: 0x2f4744 },
        { x: 0.22, y: 0.98, z: -0.45, w: 0.07, h: 0.08, d: 0.6, c: 0x283236 },
        { x: 0.22, y: 0.99, z: -0.43, w: 0.085, h: 0.08, d: 0.23, c: 0x9e7050 },
        { x: 0.22, y: 0.9, z: -0.2, w: 0.05, h: 0.18, d: 0.07, c: 0x283236 },
        { x: 0, y: 0.88, z: 0, w: 0.6, h: 0.09, d: 0.34, c: 0x2b3330 },
      ],
      this.actorMat,
    )
    const legs: T.Group[] = [],
      arms: T.Group[] = []
    for (const side of [-1, 1]) {
      const leg = new T.Group()
      leg.position.set(side * 0.16, 0.78, 0)
      leg.add(
        this.assemble(
          [
            { x: 0, y: -0.31, z: 0, w: 0.23, h: 0.58, d: 0.25, c: 0x535c50 },
            { x: 0, y: -0.69, z: -0.055, w: 0.25, h: 0.19, d: 0.35, c: 0x2c3834 },
            { x: side * 0.02, y: -0.5, z: -0.13, w: 0.2, h: 0.12, d: 0.05, c: 0x3b4744 },
          ],
          this.actorMat,
        ),
      )
      root.add(leg)
      legs.push(leg)
      const arm = new T.Group()
      arm.position.set(side * 0.37, 1.2, 0)
      arm.add(
        this.assemble(
          [
            { x: 0, y: -0.21, z: -0.08, w: 0.2, h: 0.43, d: 0.22, c: 0x4c6b5c, rx: -0.4 },
            { x: 0, y: -0.37, z: -0.18, w: 0.18, h: 0.15, d: 0.18, c: 0x283c36 },
            { x: 0, y: -0.1, z: 0.02, w: 0.21, h: 0.13, d: 0.23, c: 0xd6a364 },
          ],
          this.actorMat,
        ),
      )
      root.add(arm)
      arms.push(arm)
    }
    root.add(torso)
    root.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    const shadow = new T.Mesh(
      new T.CircleGeometry(0.52, 20),
      new T.MeshBasicMaterial({
        color: 0x343730,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    )
    shadow.rotation.x = -Math.PI / 2
    this.scene.add(shadow, root)
    this.players.set(p.id, { root, legs, arms, shadow })
    return this.players.get(p.id)!
  }
  updatePlayers(players: Player[], localId: string) {
    const seen = new Set<string>()
    for (const p of players) {
      if (p.id === localId) continue
      seen.add(p.id)
      const a = this.players.get(p.id) ?? this.actor(p)
      const alive = p.health > 0
      a.root.visible = alive
      a.shadow.visible = alive
      a.root.position.set(p.x, p.y, p.z)
      a.root.rotation.y = p.yaw
      a.shadow.position.set(p.x, 0.018, p.z)
      a.shadow.scale.setScalar(1 + Math.max(0, p.y) * 0.1)
      const walk = Math.min(1, Math.hypot(p.vx, p.vz) / 6)
      a.legs.forEach(
        (leg, n) =>
          (leg.rotation.x =
            Math.sin(this.time * 13 + n * Math.PI) * 0.65 * walk),
      )
      a.arms.forEach((arm, n) => {
        arm.rotation.x = 0.24 - p.pitch * 0.7 + n * 0.05
        arm.rotation.z = n ? -0.08 : 0.08
      })
    }
    for (const [id, a] of this.players)
      if (!seen.has(id)) {
        this.scene.remove(a.root, a.shadow)
        a.root.traverse((o) => {
          if (o instanceof T.Mesh) o.geometry.dispose()
        })
        a.shadow.geometry.dispose()
        ;(a.shadow.material as T.Material).dispose()
        this.players.delete(id)
      }
  }
  shot(weapon: Weapon) {
    const spec = WEAPONS[weapon]
    this.kick = Math.min(weapon === 'sniper' ? 0.24 : 0.16, this.kick + spec.kick)
    if (weapon === 'knife') {
      this.slash = 1
      return
    }
    const at = this.muzzles[weapon]
    const group = this.weapons[weapon]
    if (this.flash.parent !== group) group.add(this.flash)
    this.flash.position.copy(at)
    this.flash.scale.setScalar(weapon === 'rocket' ? 0.6 : 0.38 + Math.random() * 0.14)
    ;(this.flash.material as T.SpriteMaterial).rotation = Math.random() * Math.PI * 2
    this.flash.visible = true
    this.flashLife = 0.055
    this.flashLight.color.setHex(weapon === 'rocket' ? 0xff9c5a : 0xffd8a0)
    this.flashLight.intensity = weapon === 'sniper' ? 9 : 5
    this.barrelSpin = 1
  }
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, color: T.Color) {
    const i = this.nextSpark
    this.nextSpark = (this.nextSpark + 1) % this.sparkMax
    const s = this.sparks[i]
    s.x = x
    s.y = y
    s.z = z
    s.vx = vx
    s.vy = vy
    s.vz = vz
    s.life = s.max = life
    s.r = color.r
    s.g = color.g
    s.b = color.b
  }
  sparksAt(at: Vec3, count: number, color: number, speed: number, spread: number) {
    const c = new T.Color(color)
    for (let n = 0; n < count; n++) {
      const a = Math.random() * Math.PI * 2,
        b = Math.random() * Math.PI - Math.PI / 2,
        v = speed * (0.35 + Math.random() * 0.9)
      this.spark(
        at.x + (Math.random() - 0.5) * spread,
        at.y + (Math.random() - 0.5) * spread,
        at.z + (Math.random() - 0.5) * spread,
        Math.cos(a) * Math.cos(b) * v,
        Math.sin(b) * v + 1.1,
        Math.sin(a) * Math.cos(b) * v,
        0.3 + Math.random() * 0.5,
        c,
      )
    }
  }
  tracer(from: Vec3, to: Vec3, color: number, life: number) {
    const i = this.nextTracer
    this.nextTracer = (this.nextTracer + 1) % this.tracerMax
    const pos = this.tracerMesh.geometry.getAttribute('position') as T.BufferAttribute,
      col = this.tracerMesh.geometry.getAttribute('color') as T.BufferAttribute,
      c = new T.Color(color)
    pos.setXYZ(i * 2, from.x, from.y, from.z)
    pos.setXYZ(i * 2 + 1, to.x, to.y, to.z)
    col.setXYZ(i * 2, c.r, c.g, c.b)
    col.setXYZ(i * 2 + 1, c.r, c.g, c.b)
    pos.needsUpdate = true
    col.needsUpdate = true
    this.tracerColor[i] = { r: c.r, g: c.g, b: c.b }
    this.tracerLife[i] = this.tracerMaxLife[i] = life
  }
  updateEffects(dt: number) {
    const pos = this.sparkMesh.geometry.getAttribute('position') as T.BufferAttribute,
      col = this.sparkMesh.geometry.getAttribute('color') as T.BufferAttribute
    let active = false
    for (let n = 0; n < this.sparkMax; n++) {
      const s = this.sparks[n]
      if (s.life <= 0) continue
      active = true
      s.life -= dt
      s.vy -= 9.5 * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.z += s.vz * dt
      if (s.life <= 0) {
        pos.setXYZ(n, 0, -999, 0)
        col.setXYZ(n, 0, 0, 0)
        continue
      }
      const fade = Math.min(1, s.life / s.max)
      pos.setXYZ(n, s.x, s.y, s.z)
      col.setXYZ(n, s.r * fade, s.g * fade, s.b * fade)
    }
    if (active) {
      pos.needsUpdate = true
      col.needsUpdate = true
    }
    const tcol = this.tracerMesh.geometry.getAttribute('color') as T.BufferAttribute,
      tpos = this.tracerMesh.geometry.getAttribute('position') as T.BufferAttribute
    let traces = false
    for (let n = 0; n < this.tracerMax; n++) {
      if (this.tracerLife[n] <= 0) continue
      traces = true
      this.tracerLife[n] -= dt
      if (this.tracerLife[n] <= 0) {
        tcol.setXYZ(n * 2, 0, 0, 0)
        tcol.setXYZ(n * 2 + 1, 0, 0, 0)
        tpos.setXYZ(n * 2, 0, -999, 0)
        tpos.setXYZ(n * 2 + 1, 0, -999, 0)
        continue
      }
      const fade = Math.pow(this.tracerLife[n] / this.tracerMaxLife[n], 0.4),
        c = this.tracerColor[n]
      tcol.setXYZ(n * 2, c.r * fade, c.g * fade, c.b * fade)
      tcol.setXYZ(n * 2 + 1, c.r * fade, c.g * fade, c.b * fade)
    }
    if (traces) tcol.needsUpdate = true
    if (traces) tpos.needsUpdate = true
    for (let n = this.rockets.length - 1; n >= 0; n--) {
      const r = this.rockets[n]
      r.life -= dt
      r.mesh.position.x += r.vx * dt
      r.mesh.position.y += r.vy * dt
      r.mesh.position.z += r.vz * dt
      r.trail -= dt
      if (r.trail <= 0) {
        r.trail = 0.03
        this.sparksAt(r.mesh.position, 1, 0xffa860, 1.4, 0.16)
      }
      if (r.life <= 0) {
        this.scene.remove(r.mesh)
        r.mesh.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.geometry.dispose()
            ;(o.material as T.Material).dispose()
          }
        })
        this.rockets.splice(n, 1)
      }
    }
    if (this.ringLife > 0) {
      this.ringLife -= dt
      const t = Math.max(0, this.ringLife / 0.5)
      this.ring.visible = t > 0
      this.ring.scale.setScalar(0.4 + (1 - t) * 5)
      ;(this.ring.material as T.MeshBasicMaterial).opacity = t * 0.85
    }
    this.boomLight.intensity *= Math.exp(-dt * 9)
    this.flashLife = Math.max(0, this.flashLife - dt)
    this.flash.visible = this.flashLife > 0
    this.flashLight.intensity *= Math.exp(-dt * 26)
    this.barrelSpin *= Math.exp(-dt * 3)
    this.barrels.rotation.z += dt * (2 + this.barrelSpin * 30)
    this.dust.position.y = Math.sin(this.time * 0.12) * 0.35
    this.dust.position.x = Math.sin(this.time * 0.05) * 1.4
    this.dust.rotation.y = this.time * 0.004
  }
  event(e: GameEvent, localId: string) {
    if (e.type === 'shot') {
      const beam =
        e.weapon === 'sniper'
          ? 0xcdf4ff
          : e.weapon === 'minigun'
            ? 0xffd39a
            : 0xffe2aa
      if (
        e.weapon !== 'knife' &&
        (e.id !== localId || e.weapon === 'sniper')
      )
        this.tracer(
          e.from,
          e.to,
          beam,
          e.weapon === 'sniper' ? 0.26 : e.weapon === 'minigun' ? 0.045 : 0.08,
        )
      if (e.weapon === 'knife') {
        if (e.hit) this.sparksAt(e.to, 4, 0xc06a4a, 2.4, 0.3)
        return
      }
      const count = e.hit ? (e.weapon === 'sniper' ? 16 : 7) : e.weapon === 'minigun' ? 2 : 4
      this.sparksAt(e.to, count, e.hit ? 0xff8a5c : 0xf0dab7, 4.4, 0.4)
      if (e.hit) this.sparksAt(e.to, 5, 0xb85f42, 2.2, 0.34)
      if (e.weapon === 'sniper' || e.weapon === 'rocket')
        this.sparksAt(e.to, 6, 0xfff4d0, 3.4, 0.3)
    } else if (e.type === 'rocket') this.addRocket(e.from, e.dir)
    else if (e.type === 'explosion') this.explosion(e.at, e.radius)
  }
  addRocket(from: Vec3, dir: Vec3) {
    const group = new T.Group()
    const body = new T.Mesh(
      new T.CapsuleGeometry(0.07, 0.26, 4, 8),
      new T.MeshStandardMaterial({ color: 0x4b5a4c, roughness: 0.6, metalness: 0.35 }),
    )
    body.rotation.x = Math.PI / 2
    group.add(body)
    const flame = new T.Sprite(
      new T.SpriteMaterial({
        map: this.glow,
        color: 0xffb066,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    flame.scale.setScalar(0.5)
    flame.position.z = 0.34
    group.add(flame)
    group.position.set(from.x, from.y, from.z)
    const axis = new T.Vector3(dir.x, dir.y, dir.z).normalize()
    group.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), axis)
    this.scene.add(group)
    this.rockets.push({
      mesh: group,
      vx: dir.x * 32,
      vy: dir.y * 32,
      vz: dir.z * 32,
      life: 5,
      trail: 0,
    })
  }
  explosion(at: Vec3, radius: number) {
    this.sparksAt(at, 36, 0xffb066, 11, 1.1)
    this.sparksAt(at, 18, 0xfff0c0, 7, 0.7)
    this.sparksAt(at, 14, 0x4a4238, 3.4, 1.6)
    this.ring.position.set(at.x, at.y + 0.06, at.z)
    this.ringLife = 0.5
    this.ring.visible = true
    this.boomLight.position.set(at.x, at.y + 0.4, at.z)
    this.boomLight.intensity = 70
    for (let n = this.rockets.length - 1; n >= 0; n--) {
      const p = this.rockets[n].mesh.position
      if (Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) < radius + 1.2) {
        this.scene.remove(this.rockets[n].mesh)
        this.rockets.splice(n, 1)
      }
    }
  }
  render(
    dt: number,
    local?: Player,
    look?: { yaw: number; pitch: number; aim: boolean },
    idle = false,
  ) {
    this.time += dt
    this.updateEffects(dt)
    if (!local) {
      const a = Math.sin(this.time * 0.045) * 0.08
      this.camera.position.set(27 + Math.sin(a) * 7, 20, 31)
      this.camera.lookAt(-3, 2, -2)
      this.camera.fov = 58
      this.camera.updateProjectionMatrix()
    } else if (look) {
      const speed = Math.hypot(local.vx, local.vz),
        zoom = WEAPONS[local.weapon].zoom
      this.bob += dt * speed * 1.5
      if (!this.wasGrounded && local.grounded) this.landing = 0.055
      this.wasGrounded = local.grounded
      this.landing *= Math.exp(-dt * 14)
      this.aim +=
        (Number(look.aim && zoom > 0) - this.aim) *
        (1 - Math.exp(-dt * (zoom > 30 ? 9 : 15)))
      this.camera.position.set(
        local.x,
        local.y +
          EYE -
          this.landing +
          (local.grounded ? Math.sin(this.bob * 2) * 0.012 : 0),
        local.z,
      )
      const recoil = spray(Math.max(0, local.shot - 1), look.aim, local.weapon)
      this.camera.rotation.order = 'YXZ'
      this.camera.rotation.set(
        look.pitch + this.kick * 0.24 + recoil.pitch,
        look.yaw + recoil.yaw,
        0,
      )
      this.camera.fov =
        this.fov - this.aim * zoom + Math.max(0, speed - 8) * 0.35
      this.camera.updateProjectionMatrix()
      const alive = local.health > 0
      for (const key of weaponOrder)
        this.weapons[key].visible =
          key === local.weapon &&
          alive &&
          !(key === 'sniper' && this.aim > 0.7)
      const g = this.weapons[local.weapon]
      if (this.flash.parent !== g) g.add(this.flash)
      this.flash.position.copy(this.muzzles[local.weapon])
      const reload =
        local.reloadUntil > 0
          ? Math.sin(Math.max(0, Math.min(1, this.reload)) * Math.PI)
          : 0
      const hold = {
        rifle: { x: 0.24, y: -0.26, z: -0.65 },
        sniper: { x: 0.22, y: -0.25, z: -0.62 },
        minigun: { x: 0.27, y: -0.3, z: -0.7 },
        rocket: { x: 0.25, y: -0.29, z: -0.72 },
        knife: { x: 0.24, y: -0.26, z: -0.65 },
      }[local.weapon]
      g.position.set(
        hold.x * (1 - this.aim * 0.92) + Math.cos(this.bob) * 0.009,
        hold.y +
          this.aim * 0.1 -
          Math.abs(Math.sin(this.bob)) * 0.009 -
          reload * 0.22,
        hold.z + this.kick + 0.08 * this.slash,
      )
      g.rotation.set(
        this.kick * 0.65 + reload * 0.65 - this.slash * 0.7,
        -0.035 + this.slash * 0.5,
        -0.03 - reload * 0.5 + this.slash * 0.7,
      )
    }
    // three allocates the shadow depth texture inside the first shadow pass.
    // If that pass never runs, every lit material samples a plain texture with a
    // depth sampler, the driver drops the draw call and the arena is invisible.
    // The pass is depth-only and cheap, so keep it on every frame.
    this.post.render(dt, !!local && !!look && !idle)
  }
}
