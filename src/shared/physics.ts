import { solids, type Vec3 } from './world'
export const DT = 1 / 60,
  HEIGHT = 1.72,
  EYE = 1.53,
  RADIUS = 0.31
export type Weapon = 'rifle' | 'sniper' | 'minigun' | 'rocket' | 'knife'
export type Gun = Exclude<Weapon, 'knife'>
export type WeaponSpec = {
  name: string
  short: string
  key: string
  mag: number
  interval: number
  reload: number
  damage: number
  head: number
  range: number
  speed: number
  aimSpeed: number
  zoom: number
  kick: number
}
export const weaponOrder: Weapon[] = [
  'rifle',
  'sniper',
  'minigun',
  'rocket',
  'knife',
]
export const WEAPONS: Record<Weapon, WeaponSpec> = {
  rifle: {
    name: 'AK-47',
    short: 'Rifle',
    key: '1',
    mag: 30,
    interval: 0.105,
    reload: 1.65,
    damage: 34,
    head: 76,
    range: 90,
    speed: 7.2,
    aimSpeed: 0.61,
    zoom: 18,
    kick: 0.065,
  },
  sniper: {
    name: 'Tundra .50',
    short: 'Sniper',
    key: '2',
    mag: 5,
    interval: 1.15,
    reload: 2.7,
    damage: 92,
    head: 180,
    range: 170,
    speed: 6.7,
    aimSpeed: 0.34,
    zoom: 52,
    kick: 0.16,
  },
  minigun: {
    name: 'Vulcan',
    short: 'Minigun',
    key: '3',
    mag: 150,
    interval: 0.05,
    reload: 3.4,
    damage: 15,
    head: 23,
    range: 75,
    speed: 6.1,
    aimSpeed: 0.72,
    zoom: 8,
    kick: 0.022,
  },
  rocket: {
    name: 'Breacher',
    short: 'Rocket',
    key: '4',
    mag: 1,
    interval: 0.85,
    reload: 2.5,
    damage: 108,
    head: 0,
    range: 150,
    speed: 6.9,
    aimSpeed: 0.8,
    zoom: 0,
    kick: 0.19,
  },
  knife: {
    name: 'Knife',
    short: 'Knife',
    key: '5',
    mag: 0,
    interval: 0.46,
    reload: 0,
    damage: 65,
    head: 0,
    range: 2.25,
    speed: 9.3,
    aimSpeed: 0.9,
    zoom: 0,
    kick: 0,
  },
}
export const fullMags = (): Record<Gun, number> => ({
  rifle: WEAPONS.rifle.mag,
  sniper: WEAPONS.sniper.mag,
  minigun: WEAPONS.minigun.mag,
  rocket: WEAPONS.rocket.mag,
})
export type Input = {
  seq: number
  yaw: number
  pitch: number
  forward: number
  side: number
  jump: boolean
  fire: boolean
  reload: boolean
  aim: boolean
  weapon: Weapon
}
export type Body = Vec3 & {
  vx: number
  vy: number
  vz: number
  grounded: boolean
}
export const idleInput = (): Input => ({
  seq: 0,
  yaw: 0,
  pitch: 0,
  forward: 0,
  side: 0,
  jump: false,
  fire: false,
  reload: false,
  aim: false,
  weapon: 'rifle',
})
export const body = (x = 0, y = 0, z = 0): Body => ({
  x,
  y,
  z,
  vx: 0,
  vy: 0,
  vz: 0,
  grounded: false,
})
export function move(p: Body, i: Input, dt = DT) {
  let wx = -Math.sin(i.yaw) * i.forward + Math.cos(i.yaw) * i.side,
    wz = -Math.cos(i.yaw) * i.forward - Math.sin(i.yaw) * i.side
  const len = Math.hypot(wx, wz)
  if (len > 0) {
    wx /= len
    wz /= len
  }
  const spec = WEAPONS[i.weapon] ?? WEAPONS.rifle,
    speed = spec.speed * (i.aim ? spec.aimSpeed : 1)
  // Jump before friction preserves momentum and rewards chained landing jumps.
  if (p.grounded && i.jump) {
    p.vy = 8.2
    p.grounded = false
  }
  if (p.grounded) {
    const v = Math.hypot(p.vx, p.vz),
      drop = Math.max(v, 3) * 9 * dt,
      scale = v > 0 ? Math.max(0, v - drop) / v : 0
    p.vx *= scale
    p.vz *= scale
  }
  if (len > 0) {
    const projection = p.vx * wx + p.vz * wz
    const wish = p.grounded ? speed : Math.min(speed, 2.1)
    const add = Math.min(
      Math.max(0, wish - projection),
      (p.grounded ? speed * 14 : 24) * dt,
    )
    p.vx += add * wx
    p.vz += add * wz
  }
  const max = i.weapon === 'knife' ? 15 : 12.3,
    hs = Math.hypot(p.vx, p.vz)
  if (hs > max) {
    p.vx *= max / hs
    p.vz *= max / hs
  }
  p.vy = Math.max(-35, p.vy - 23 * dt)
  const steps = Math.max(
    1,
    Math.ceil(
      (Math.max(Math.abs(p.vx), Math.abs(p.vy), Math.abs(p.vz)) * dt) / 0.18,
    ),
  )
  p.grounded = false
  for (let n = 0; n < steps; n++)
    for (const axis of ['x', 'z', 'y'] as const) {
      const velocity = axis === 'x' ? 'vx' : axis === 'y' ? 'vy' : 'vz',
        delta = (p[velocity] * dt) / steps
      p[axis] += delta
      for (const b of solids) {
        const min = { x: b.x - b.w / 2, y: b.y - b.h / 2, z: b.z - b.d / 2 },
          max = { x: b.x + b.w / 2, y: b.y + b.h / 2, z: b.z + b.d / 2 }
        if (
          p.x + RADIUS <= min.x + 1e-6 ||
          p.x - RADIUS >= max.x - 1e-6 ||
          p.z + RADIUS <= min.z + 1e-6 ||
          p.z - RADIUS >= max.z - 1e-6 ||
          p.y + HEIGHT <= min.y + 1e-6 ||
          p.y >= max.y - 1e-6
        )
          continue
        if (axis === 'y') {
          p.y = delta > 0 ? min.y - HEIGHT : max.y
          if (delta <= 0) p.grounded = true
        } else p[axis] = delta > 0 ? min[axis] - RADIUS : max[axis] + RADIUS
        p[velocity] = 0
      }
    }
  if (p.y < -10) {
    p.y = 0
    p.vy = 0
  }
}
export function validInput(v: unknown): v is Input {
  if (!v || typeof v !== 'object') return false
  const i = v as Input
  return (
    Number.isSafeInteger(i.seq) &&
    i.seq > 0 &&
    i.seq < 2 ** 31 &&
    Number.isFinite(i.yaw) &&
    Math.abs(i.yaw) < 1e6 &&
    Number.isFinite(i.pitch) &&
    Math.abs(i.pitch) <= 1.5 &&
    [-1, 0, 1].includes(i.forward) &&
    [-1, 0, 1].includes(i.side) &&
    ['jump', 'fire', 'reload', 'aim'].every(
      (k) => typeof (i as any)[k] === 'boolean',
    ) &&
    typeof i.weapon === 'string' &&
    Object.prototype.hasOwnProperty.call(WEAPONS, i.weapon)
  )
}
export function spray(shot: number, aim: boolean, weapon: Weapon = 'rifle') {
  const recoil =
    weapon === 'minigun'
      ? { pitch: 0.0032, yaw: 0.0031 }
      : weapon === 'sniper'
        ? { pitch: 0.012, yaw: 0.006 }
        : weapon === 'rocket'
          ? { pitch: 0.02, yaw: 0.01 }
          : { pitch: 0.0045, yaw: 0.0019 }
  const scale = aim ? 0.7 : 1
  return {
    pitch: Math.min(shot, 10) * recoil.pitch * scale,
    yaw: Math.sin(shot * 1.7) * Math.min(shot, 9) * recoil.yaw * scale,
  }
}
