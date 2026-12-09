export type Vec3 = { x: number; y: number; z: number }
export type BoxMaterial = 'stone' | 'teal' | 'wood' | 'dark' | 'trim'
export type Box = {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  material: BoxMaterial
  solid: boolean
}
export type Spawn = Vec3 & { yaw: number }
export type MapId = 'quarry' | 'foundry' | 'ridge'
export type Palette = Record<BoxMaterial, number>
export type MapTheme = {
  palette: Palette
  sky: [string, string, string, string]
  glow: string
  fog: { color: number; near: number; far: number }
  hemi: { sky: number; ground: number; intensity: number }
  sun: { color: number; intensity: number; position: [number, number, number] }
  fill: { color: number; intensity: number }
  ground: number
  surround: 'quarry' | 'foundry' | 'ridge'
}
export type MapDefinition = {
  id: MapId
  name: string
  number: string
  blurb: string
  boxes: Box[]
  solids: Box[]
  spawns: Spawn[]
  waypoints: Vec3[]
  plants: [number, number][]
  theme: MapTheme
}

type BoxFn = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  material?: BoxMaterial,
  solid?: boolean,
) => void
const make = (
  id: MapId,
  name: string,
  number: string,
  blurb: string,
  theme: MapTheme,
  build: (box: BoxFn) => void,
  spawns: Spawn[],
  waypoints: [number, number][],
  plants: [number, number][],
): MapDefinition => {
  const boxes: Box[] = []
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    material: BoxMaterial = 'stone',
    solid = true,
  ) => boxes.push({ x, y, z, w, h, d, material, solid })
  build(box)
  return {
    id,
    name,
    number,
    blurb,
    boxes,
    solids: boxes.filter((b) => b.solid),
    spawns,
    waypoints: waypoints.map(([x, z]) => ({ x, y: 0, z })),
    plants,
    theme,
  }
}

// A compact, deliberately asymmetric three-lane arena. All collision is shared.
const quarry = make(
  'quarry',
  'Quarry',
  '01',
  'Stone yard · three lanes',
  {
    palette: {
      stone: 0xc5ab88,
      teal: 0x416d6a,
      wood: 0x957650,
      dark: 0x26383b,
      trim: 0xead2a8,
    },
    sky: ['#5c8ea5', '#9fc2c8', '#ded9c0', '#c9b18f'],
    glow: 'rgba(255,242,206,0.95)',
    fog: { color: 0xc8cdb9, near: 62, far: 155 },
    hemi: { sky: 0xdceefd, ground: 0x9b7958, intensity: 2.6 },
    sun: { color: 0xffe3af, intensity: 3.1, position: [-28, 46, 23] },
    fill: { color: 0xa9d0c8, intensity: 0.5 },
    ground: 0xbaaa8e,
    surround: 'quarry',
  },
  (box) => {
    box(0, -0.6, 0, 54, 1.2, 48, 'stone')
    box(-25, 4, 0, 2, 8, 46)
    box(25, 4, 0, 2, 8, 46)
    box(0, 4, -23, 48, 8, 2)
    box(0, 4, 23, 48, 8, 2)
    // West workshop: traversable doorway and covered arcade.
    box(-21, 2.9, -13, 1, 5.8, 10)
    box(-9, 2.9, -13, 1, 5.8, 10)
    box(-15, 2.9, -18, 13, 5.8, 1)
    box(-15, 6, -13, 14, 0.5, 11, 'trim')
    // Southern wall has a generous opening.
    box(-19.6, 2.9, -8, 4.8, 5.8, 1)
    box(-10.4, 2.9, -8, 4.8, 5.8, 1)
    box(-15, 4.8, -8, 4.4, 2, 1)
    // East storage and its cut-through.
    box(15, 3.6, 10, 13, 7.2, 1)
    box(21, 3.6, 5, 1, 7.2, 10)
    box(9, 3.6, 5, 1, 7.2, 10)
    box(11, 3.6, 0, 4, 7.2, 1)
    box(19, 3.6, 0, 4, 7.2, 1)
    box(15, 6, 0, 4, 2.4, 1)
    box(15, 7.4, 5, 14, 0.4, 11, 'trim')
    // Central stone saw, contrasting steel container, readable cover.
    box(-1, 1.2, -1, 6, 2.4, 4, 'stone')
    box(-1, 2.52, -1, 6.3, 0.24, 4.3, 'trim')
    box(3.4, 3.9, -2.1, 1.2, 7.8, 1.2)
    box(3.4, 7.9, -2.1, 1.7, 0.4, 1.7, 'trim')
    box(-10, 1.45, 8, 3.2, 2.9, 6.4, 'teal')
    box(-10, 2.95, 8, 3.4, 0.18, 6.6, 'trim')
    box(13, 1.35, -11, 5.4, 2.7, 3, 'teal')
    box(13, 2.78, -11, 5.6, 0.16, 3.2, 'trim')
    box(-4, 0.65, 12, 2.3, 1.3, 2.3, 'wood')
    box(-5, 0.45, 14.6, 2, 0.9, 2, 'wood')
    box(5, 0.65, -14, 2.4, 1.3, 2.4, 'wood')
    box(7.7, 0.6, -15.6, 2, 1.2, 2, 'wood')
    box(2, 1, 18.6, 8, 2, 1.2)
    box(-1, 2.08, 18.6, 2, 0.16, 1.4, 'trim')
    box(-19, 0.5, 4, 3, 1, 3, 'stone')
    box(-19, 0.2, 6.2, 3, 0.4, 1.4, 'stone')
    box(19, 0.5, -4, 3, 1, 2.8, 'stone')
    box(19, 0.2, -6, 3, 0.4, 1.4, 'stone')
  },
  [
    { x: -21, y: 0, z: 18, yaw: -0.86 },
    { x: 21, y: 0, z: -18, yaw: 2.28 },
    { x: -17, y: 0, z: -13, yaw: Math.PI },
    { x: 15, y: 0, z: 6, yaw: 0 },
    { x: 0, y: 0, z: -19, yaw: Math.PI },
    { x: 18, y: 0, z: 18, yaw: 0.78 },
    { x: -21, y: 0, z: -3, yaw: -1.57 },
    { x: 0, y: 0, z: 13, yaw: 0 },
  ],
  [
    [-20, 18], [-15, 15], [-6, 18], [6, 16], [18, 18], [21, 13],
    [16, 13], [6, 10], [4, 4], [14, -4], [21, -9], [20, -18],
    [8, -19], [-2, -18], [-6, -13], [-15, -13], [-15, -4], [-21, -3],
    [-16, 2], [-17, 11], [-5, 5], [-5, -5], [4, -7],
  ],
  [[-22, 19], [22, -19], [-6, -20], [21, 20]],
)

// A hot, enclosed steel hall: long sightlines, furnace blocks and a catwalk.
const foundry = make(
  'foundry',
  'Foundry',
  '02',
  'Steel hall · tight lanes',
  {
    palette: {
      stone: 0x596166,
      teal: 0x8d4f38,
      wood: 0x6b5847,
      dark: 0x232b2f,
      trim: 0xd9a05a,
    },
    sky: ['#1a2a3a', '#4d6475', '#b97a55', '#e6b27b'],
    glow: 'rgba(255,178,112,0.9)',
    fog: { color: 0x8b7461, near: 55, far: 145 },
    hemi: { sky: 0xa9c4d8, ground: 0x5c4436, intensity: 2.2 },
    sun: { color: 0xffb87a, intensity: 2.9, position: [-34, 38, 16] },
    fill: { color: 0x8aa6b8, intensity: 0.7 },
    ground: 0x5a5147,
    surround: 'foundry',
  },
  (box) => {
    box(0, -0.6, 0, 56, 1.2, 50, 'stone')
    box(-28, 5, 0, 2, 10, 50)
    box(28, 5, 0, 2, 10, 50)
    box(0, 5, -25, 54, 10, 2)
    box(0, 5, 25, 54, 10, 2)
    // North-west furnace and its stack.
    box(-14, 2.2, -12, 9, 4.4, 7, 'teal')
    box(-14, 4.5, -12, 9.4, 0.3, 7.4, 'trim')
    box(-14, 8, -12, 2.2, 12, 2.2, 'stone')
    box(-14, 14.1, -12, 2.7, 0.3, 2.7, 'trim')
    // East machine block and pipe run.
    box(16, 1.6, -10, 6, 3.2, 8, 'stone')
    box(16, 3.4, -10, 6.4, 0.4, 8.4, 'trim')
    box(12.5, 0.7, -3, 1.2, 1.4, 9, 'teal')
    // Central anvil and the overhead catwalk.
    box(1, 0.8, 0, 5, 1.6, 5, 'stone')
    box(1, 1.7, 0, 5.3, 0.2, 5.3, 'trim')
    box(0, 4.8, 8, 30, 0.4, 2, 'dark')
    box(-15, 2.3, 8, 0.6, 4.6, 0.6, 'stone')
    box(15, 2.3, 8, 0.6, 4.6, 0.6, 'stone')
    // West container and crate stack.
    box(-22, 1.5, 8, 4, 3, 12, 'teal')
    box(-22, 3.1, 8, 4.3, 0.2, 12.3, 'trim')
    box(-20, 1.1, 16, 3, 2.2, 6, 'wood')
    // South-east container and low crates.
    box(20, 1.4, 14, 5, 2.8, 10, 'teal')
    box(20, 2.9, 14, 5.4, 0.2, 10.4, 'trim')
    box(13, 0.8, 19, 4, 1.6, 4, 'wood')
    // Low dividing walls and a north cover block.
    box(-13, 1, 15, 8, 2, 1, 'stone')
    box(-18, 1, 3, 1, 2, 8, 'stone')
    box(8, 1.2, -18, 8, 2.4, 1, 'teal')
    box(18, 1, -20, 3, 2, 4, 'wood')
    box(6, 1.6, -8, 4, 3.2, 4, 'stone')
    box(6, 3.3, -8, 4.3, 0.2, 4.3, 'trim')
    // Silhouette pipes against the north wall.
    box(-23, 4, -23, 0.8, 8, 0.8, 'dark')
    box(-20, 5.5, -23, 0.6, 5, 0.6, 'dark')
    box(-17, 3, -23, 0.7, 6, 0.7, 'dark')
  },
  [
    { x: -23, y: 0, z: 21, yaw: -1.57 },
    { x: 23, y: 0, z: -21, yaw: 2.35 },
    { x: -24, y: 0, z: -20, yaw: -2.35 },
    { x: 24, y: 0, z: 4, yaw: 2.4 },
    { x: 0, y: 0, z: -21, yaw: Math.PI },
    { x: 0, y: 0, z: 21, yaw: 0 },
    { x: -8, y: 0, z: 4, yaw: -1.57 },
    { x: 9, y: 0, z: 3, yaw: 1.57 },
  ],
  [
    [-22, 18], [-12, 20], [-2, 16], [8, 20], [14, 13], [23, 8],
    [23, -4], [22, -16], [12, -20], [2, -16], [-6, -20], [-14, -18],
    [-23, -14], [-24, -2], [-18, 10], [-12, 8], [-6, 2], [4, 10],
    [8, -2], [14, 6], [16, -2], [6, -12], [0, -6], [-10, -4],
  ],
  [],
)

// An open desert ruin: bright light, long sightlines and low adobe cover.
const ridge = make(
  'ridge',
  'Ridge',
  '03',
  'Desert ruin · long shots',
  {
    palette: {
      stone: 0xd8b184,
      teal: 0x9a6b4a,
      wood: 0x8f6c47,
      dark: 0x4a3a30,
      trim: 0xf2ddb4,
    },
    sky: ['#4c86b4', '#9cc4d2', '#e8dec6', '#d7b285'],
    glow: 'rgba(255,242,208,0.95)',
    fog: { color: 0xd9c7a5, near: 75, far: 180 },
    hemi: { sky: 0xe2f1ff, ground: 0xc29b70, intensity: 2.3 },
    sun: { color: 0xffe9c2, intensity: 3.1, position: [32, 52, -20] },
    fill: { color: 0x9ebfc9, intensity: 0.45 },
    ground: 0xd9c19a,
    surround: 'ridge',
  },
  (box) => {
    box(0, -0.6, 0, 60, 1.2, 54, 'stone')
    box(-30, 1.1, 0, 2, 2.2, 54)
    box(30, 1.1, 0, 2, 2.2, 54)
    box(0, 1.1, -27, 58, 2.2, 2)
    box(0, 1.1, 27, 58, 2.2, 2)
    // Central adobe keep.
    box(0, 3, -2, 6, 6, 6, 'stone')
    box(0, 6.1, -2, 6.5, 0.25, 6.5, 'trim')
    // North-west ruin with a walkable doorway.
    box(-17, 1.8, -17.5, 9, 3.6, 0.8, 'stone')
    box(-21.5, 1.8, -14, 0.8, 3.6, 7, 'stone')
    box(-12.5, 1.8, -14, 0.8, 3.6, 7, 'stone')
    box(-19.5, 1.8, -10.5, 4, 3.6, 0.8, 'stone')
    box(-14, 1.8, -10.5, 3, 3.6, 0.8, 'stone')
    box(-17, 3.7, -14, 9.4, 0.3, 7.4, 'trim')
    // South-east roofless house.
    box(16, 1.6, 17, 9, 3.2, 0.8, 'stone')
    box(20.2, 1.6, 14, 0.8, 3.2, 6, 'stone')
    box(11.8, 1.6, 14, 0.8, 3.2, 6, 'stone')
    box(16, 3.3, 17, 9.5, 0.2, 1, 'trim')
    // Low walls, broken cover and crates.
    box(-8, 0.8, 9, 7, 1.6, 0.8, 'stone')
    box(8, 0.9, -12, 0.8, 1.8, 8, 'stone')
    box(13, 0.7, 4, 5, 1.4, 0.8, 'stone')
    box(-9, 0.7, -6, 4, 1.4, 0.8, 'stone')
    box(4, 0.6, 18, 8, 1.2, 0.8, 'stone')
    box(-11, 0.8, -1, 4, 1.6, 1, 'stone')
    box(9, 0.8, -3, 4, 1.6, 1, 'stone')
    box(-4, 0.65, 4, 2.3, 1.3, 2.3, 'wood')
    box(-6, 0.45, 6.4, 2, 0.9, 2, 'wood')
    box(9, 0.65, -8, 2.4, 1.3, 2.4, 'wood')
    box(11.7, 0.6, -6.4, 2, 1.2, 2, 'wood')
    // Outcrops.
    box(-24, 1.2, 20, 5, 2.4, 4, 'stone')
    box(25, 1, -16, 4, 2, 5, 'stone')
    box(-25, 1.4, -20, 5, 2.8, 4, 'stone')
    box(24, 1.3, 22, 4, 2.6, 4, 'stone')
  },
  [
    { x: -25, y: 0, z: 17, yaw: -0.8 },
    { x: 25, y: 0, z: -22, yaw: 2.3 },
    { x: -25, y: 0, z: -24, yaw: -1.57 },
    { x: 25, y: 0, z: 16, yaw: 2.4 },
    { x: 0, y: 0, z: -24, yaw: Math.PI },
    { x: 0, y: 0, z: 23, yaw: 0 },
    { x: -13, y: 0, z: 2, yaw: -1.57 },
    { x: 15, y: 0, z: -18, yaw: 0 },
  ],
  [
    [-19, 19], [-16, 20], [-6, 22], [8, 22], [20, 20], [25, 10],
    [26, 0], [25, -12], [16, -22], [6, -23], [-4, -22], [-14, -21],
    [-24, -16], [-26, -6], [-24, 4], [-18, 8], [-12, -2], [-6, -8],
    [0, 7], [2, -12], [6, -10], [8, 2], [12, 8], [18, 0], [10, -4],
  ],
  [[-27, 19], [27, -20], [-27, -8], [27, 9]],
)

export const MAP_IDS: MapId[] = ['quarry', 'foundry', 'ridge']
export const MAPS: Record<MapId, MapDefinition> = { quarry, foundry, ridge }
export const DEFAULT_MAP: MapId = 'quarry'
export const isMapId = (value: unknown): value is MapId =>
  typeof value === 'string' && MAP_IDS.includes(value as MapId)
