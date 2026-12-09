import { activeMap, type MapDefinition, type Vec3 } from './world'

// A compact ground navigation grid keeps opponents out of cover and door frames.
// The grid is built once per map from that map's own collision boxes.
type Grid = {
  size: number
  width: number
  depth: number
  minX: number
  minZ: number
  walkable: boolean[]
  neighbors: number[][]
}
const size = 1.5
const cache = new Map<string, Grid>()

function build(def: MapDefinition): Grid {
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity
  for (const b of def.solids) {
    minX = Math.min(minX, b.x - b.w / 2)
    maxX = Math.max(maxX, b.x + b.w / 2)
    minZ = Math.min(minZ, b.z - b.d / 2)
    maxZ = Math.max(maxZ, b.z + b.d / 2)
  }
  minX = Math.floor((minX - 2.5) / size) * size
  minZ = Math.floor((minZ - 2.5) / size) * size
  const width = Math.ceil((maxX - minX + 2.5) / size) + 1
  const depth = Math.ceil((maxZ - minZ + 2.5) / size) + 1
  const point = (id: number): Vec3 => ({
    x: minX + (id % width) * size,
    y: 0,
    z: minZ + Math.floor(id / width) * size,
  })
  const clear = (p: Vec3) =>
    !def.solids.some(
      (b) =>
        b.y + b.h / 2 > 0.05 &&
        b.y - b.h / 2 < 1.8 &&
        Math.abs(p.x - b.x) < b.w / 2 + 0.45 &&
        Math.abs(p.z - b.z) < b.d / 2 + 0.45,
    )
  const walkable = Array.from({ length: width * depth }, (_, i) =>
    clear(point(i)),
  )
  const neighbors = walkable.map((ok, id) =>
    ok
      ? [-width, -1, 1, width]
          .map((d) => id + d)
          .filter(
            (n) =>
              walkable[n] && Math.abs((n % width) - (id % width)) <= 1,
          )
      : [],
  )
  return { size, width, depth, minX, minZ, walkable, neighbors }
}

function grid(def: MapDefinition) {
  let g = cache.get(def.id)
  if (!g) {
    g = build(def)
    cache.set(def.id, g)
  }
  return g
}

function nearest(g: Grid, p: Vec3) {
  let best = -1,
    distance = Infinity
  for (let id = 0; id < g.walkable.length; id++) {
    if (!g.walkable[id]) continue
    const x = g.minX + (id % g.width) * g.size,
      z = g.minZ + Math.floor(id / g.width) * g.size,
      d = (x - p.x) ** 2 + (z - p.z) ** 2
    if (d < distance) {
      distance = d
      best = id
    }
  }
  return best
}

function point(g: Grid, id: number): Vec3 {
  return {
    x: g.minX + (id % g.width) * g.size,
    y: 0,
    z: g.minZ + Math.floor(id / g.width) * g.size,
  }
}

export function route(from: Vec3, to: Vec3): Vec3[] {
  const g = grid(activeMap)
  const start = nearest(g, from),
    goal = nearest(g, to)
  if (start < 0 || goal < 0) return []
  const queue = [start],
    parent = new Map<number, number>([[start, -1]])
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const id = queue[cursor]
    if (id === goal) {
      const path: Vec3[] = []
      for (let at = id; at !== start; at = parent.get(at)!)
        path.push(point(g, at))
      return path.reverse()
    }
    for (const n of g.neighbors[id])
      if (!parent.has(n)) {
        parent.set(n, id)
        queue.push(n)
      }
  }
  return []
}
