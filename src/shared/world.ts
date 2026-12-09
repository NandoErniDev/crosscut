import {
  DEFAULT_MAP,
  MAPS,
  type Box,
  type MapDefinition,
  type MapId,
  type Spawn,
  type Vec3,
} from './maps'

export type { Box, MapDefinition, MapId, Spawn, Vec3 }
export { MAP_IDS, MAPS, DEFAULT_MAP, isMapId } from './maps'

// The whole simulation reads these live arrays. A new map swaps them before a
// session starts; every importer sees the new set without a reload.
export let activeMap: MapDefinition = MAPS[DEFAULT_MAP]
export let boxes: Box[] = activeMap.boxes
export let solids: Box[] = activeMap.solids
export let spawns: Spawn[] = activeMap.spawns
export let waypoints: Vec3[] = activeMap.waypoints

export function setActiveMap(id: MapId) {
  const map = MAPS[id] ?? MAPS[DEFAULT_MAP]
  activeMap = map
  boxes = map.boxes
  solids = map.solids
  spawns = map.spawns
  waypoints = map.waypoints
}

export function rayBox(origin: Vec3, dir: Vec3, min: Vec3, max: Vec3): number {
  let lo = 0,
    hi = Infinity
  for (const a of ['x', 'y', 'z'] as const) {
    if (Math.abs(dir[a]) < 1e-8) {
      if (origin[a] < min[a] || origin[a] > max[a]) return Infinity
      continue
    }
    let t1 = (min[a] - origin[a]) / dir[a],
      t2 = (max[a] - origin[a]) / dir[a]
    if (t1 > t2) [t1, t2] = [t2, t1]
    lo = Math.max(lo, t1)
    hi = Math.min(hi, t2)
    if (lo > hi) return Infinity
  }
  return lo
}

export function wallDistance(origin: Vec3, dir: Vec3): number {
  let nearest = Infinity
  for (const b of solids)
    nearest = Math.min(
      nearest,
      rayBox(
        origin,
        dir,
        { x: b.x - b.w / 2, y: b.y - b.h / 2, z: b.z - b.d / 2 },
        { x: b.x + b.w / 2, y: b.y + b.h / 2, z: b.z + b.d / 2 },
      ),
    )
  return nearest
}

export const direction = (yaw: number, pitch: number): Vec3 => ({
  x: -Math.sin(yaw) * Math.cos(pitch),
  y: Math.sin(pitch),
  z: -Math.cos(yaw) * Math.cos(pitch),
})
