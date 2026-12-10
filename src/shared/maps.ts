export type Vec3 = { x: number; y: number; z: number }
export type BoxMaterial =
  | 'stone'
  | 'teal'
  | 'wood'
  | 'dark'
  | 'trim'
  | 'snow'
  | 'ice'
  | 'lava'
  | 'neon'
  | 'gold'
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
export type MapId =
  | 'quarry'
  | 'foundry'
  | 'ridge'
  | 'shiro'
  | 'cinder'
  | 'skyhold'
  | 'neon'
  | 'lagoon'
  | 'canyon'
  | 'grove'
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
  surround: MapId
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

// Every step is a solid block. A rise of 0.7 m stays below the 1.4 m jump,
// so players can climb a staircase one jump at a time.
const stairway = (
  box: BoxFn,
  x: number,
  z: number,
  width: number,
  dir: 'n' | 's' | 'e' | 'w',
  count: number,
  run = 1.45,
  rise = 0.7,
  material: BoxMaterial = 'stone',
) => {
  for (let n = 1; n <= count; n++) {
    const h = n * rise,
      offset = (n - 0.5) * run,
      side = dir === 'e' ? x + offset : dir === 'w' ? x - offset : x,
      front = dir === 's' ? z + offset : dir === 'n' ? z - offset : z,
      w = dir === 'e' || dir === 'w' ? run : width,
      d = dir === 'n' || dir === 's' ? run : width
    box(side, h / 2, front, w, h, d, material)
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
      snow: 0xeee8da,
      ice: 0xb8d3d9,
      lava: 0xd9793f,
      neon: 0x9fd8cc,
      gold: 0xd8bc7a,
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
      snow: 0xa9a7a0,
      ice: 0x8fa8b4,
      lava: 0xff7a32,
      neon: 0xffa45c,
      gold: 0xe0b36a,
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
      snow: 0xf2e6d2,
      ice: 0xc9ddd8,
      lava: 0xe88a4f,
      neon: 0xe8c38a,
      gold: 0xdfb878,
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

// A silent snow shrine: vermilion gates, a climbable pagoda and frozen pines.
const shiro = make(
  'shiro',
  'Shiro',
  '04',
  'Japan snow shrine · three roofs',
  {
    palette: {
      stone: 0x8d9ca1,
      teal: 0xb83d32,
      wood: 0x5b3b2d,
      dark: 0x2c3743,
      trim: 0xffe2ae,
      snow: 0xf5f2e9,
      ice: 0xb9dce5,
      lava: 0xd9793f,
      neon: 0xffd59a,
      gold: 0xd9ae58,
    },
    sky: ['#6f99bd', '#bfd8e4', '#f2ede2', '#e3cfb2'],
    glow: 'rgba(255,243,218,0.92)',
    fog: { color: 0xdce7e8, near: 60, far: 165 },
    hemi: { sky: 0xe8f4ff, ground: 0xd9d6c9, intensity: 2.8 },
    sun: { color: 0xfff0d2, intensity: 2.9, position: [-25, 46, 21] },
    fill: { color: 0xbfd7e6, intensity: 0.6 },
    ground: 0xe9e6dc,
    surround: 'shiro',
  },
  (box) => {
    box(0, -0.6, 0, 60, 1.2, 54, 'snow')
    box(-29, 1.5, 0, 2, 3, 54, 'snow')
    box(29, 1.5, 0, 2, 3, 54, 'snow')
    box(0, 1.5, -26, 58, 3, 2, 'snow')
    box(0, 1.5, 26, 58, 3, 2, 'snow')
    // The pagoda base and its three landing roofs.
    box(0, 0.4, 0, 10, 0.8, 10, 'stone')
    box(0, 4, 0, 5, 6.4, 5, 'teal')
    box(0, 2, 0, 12, 0.3, 12, 'dark')
    box(0, 4.1, 0, 9, 0.3, 9, 'dark')
    box(0, 6.3, 0, 6.5, 0.35, 6.5, 'dark')
    box(0, 2.2, 0, 12.6, 0.14, 12.6, 'trim')
    box(0, 4.3, 0, 9.6, 0.14, 9.6, 'trim')
    box(0, 6.52, 0, 7, 0.14, 7, 'trim')
    box(0, 2.36, 0, 3.8, 0.5, 3.8, 'gold', false)
    box(0, 4.47, 0, 2.8, 0.5, 2.8, 'gold', false)
    box(0, 6.7, 0, 1.8, 0.6, 1.8, 'gold', false)
    // A wide south stair, then balconies that make each roof reachable.
    stairway(box, 0, 10.6, 3.4, 'n', 3, 1.4, 0.7, 'snow')
    box(5.7, 3.2, 0, 2.8, 0.3, 7, 'wood')
    box(0, 5.2, 4.7, 7, 0.3, 2.8, 'wood')
    box(-5.7, 3.2, 0, 2.8, 0.3, 7, 'wood')
    box(0, 5.2, -4.7, 7, 0.3, 2.8, 'wood')
    // Vermilion torii gate over the east approach.
    box(15.4, 2.7, 8, 0.7, 5.4, 0.7, 'teal')
    box(20.6, 2.7, 8, 0.7, 5.4, 0.7, 'teal')
    box(18, 5.45, 8, 6, 0.45, 0.9, 'teal')
    box(18, 4.85, 8, 5.3, 0.3, 0.6, 'teal')
    box(18, 6.05, 8, 6.8, 0.18, 1.3, 'dark')
    // Small shrine with a covered porch.
    box(-19, 0.35, -15, 9, 0.7, 7, 'stone')
    box(-22, 1.8, -17, 0.6, 2.9, 5, 'wood')
    box(-16, 1.8, -17, 0.6, 2.9, 5, 'wood')
    box(-19, 1.8, -19.4, 6.6, 2.9, 0.5, 'wood')
    box(-19, 3.3, -16.5, 8.4, 0.3, 6.6, 'dark')
    box(-19, 3.55, -16.5, 9.2, 0.14, 7.2, 'trim')
    box(-19, 1.2, -13.2, 4, 2.4, 0.3, 'gold', false)
    // Ice pond and snow banks.
    box(15, 0.04, -11, 10, 0.08, 7, 'ice', false)
    box(15, 0.12, -11, 10.4, 0.12, 7.4, 'snow')
    box(15, 0.04, -11, 9.2, 0.1, 6.4, 'ice', false)
    box(-23, 0.3, 12, 5, 0.6, 4, 'snow')
    box(22, 0.3, 17, 4, 0.6, 3, 'snow')
    // Pines with layered snow on their branches.
    for (const [x, z] of [[-23, 14], [22, 15], [-23, -8], [20, 7]]) {
      box(x, 1.6, z, 0.7, 3.2, 0.7, 'wood')
      box(x, 3.1, z, 3.8, 0.22, 3.8, 'teal', false)
      box(x, 3.9, z, 2.8, 0.22, 2.8, 'teal', false)
      box(x, 4.6, z, 1.7, 0.22, 1.7, 'teal', false)
      box(x, 3.35, z, 4, 0.18, 4, 'snow', false)
      box(x, 4.15, z, 3, 0.18, 3, 'snow')
    }
    // Low lanterns guide the lanes without blocking a shot.
    for (const [x, z] of [[-12, 18], [12, 18], [-12, -18], [12, -18]]) {
      box(x, 1.1, z, 0.5, 2.2, 0.5, 'wood')
      box(x, 2.35, z, 0.85, 0.7, 0.85, 'neon', false)
    }
  },
  [
    { x: -25, y: 0, z: 20, yaw: -0.85 },
    { x: 25, y: 0, z: -20, yaw: 2.3 },
    { x: -25, y: 0, z: -22, yaw: -1.57 },
    { x: 25, y: 0, z: 22, yaw: 2.4 },
    { x: 0, y: 0, z: -24.2, yaw: Math.PI },
    { x: 0, y: 0, z: 23, yaw: 0 },
    { x: -18, y: 0, z: 2, yaw: -1.57 },
    { x: 18, y: 0, z: 2, yaw: 1.57 },
  ],
  [
    [-24, 18], [-16, 20], [-8, 18], [8, 20], [18, 18], [24, 12],
    [24, 0], [23, -14], [12, -22], [0, -23], [-12, -22], [-23, -16],
    [-24, -4], [-20, 9], [-12, 10], [-8, 6], [8, 6], [12, 10],
    [18, 6], [8, -6], [-8, -6], [-14, 0], [14, 0], [20, -4],
  ],
  [],
)

// A basalt caldera: a stepped volcano in the middle and bridges over lava.
const cinder = make(
  'cinder',
  'Cinder',
  '05',
  'Lava caldera · climb the vent',
  {
    palette: {
      stone: 0x6e5856,
      teal: 0xa84c36,
      wood: 0x584139,
      dark: 0x2e2527,
      trim: 0xffb36c,
      snow: 0x928a8b,
      ice: 0x7f797d,
      lava: 0xff6a24,
      neon: 0xff8a3f,
      gold: 0xffc46b,
    },
    sky: ['#1a1014', '#57231f', '#c04d27', '#e28942'],
    glow: 'rgba(255,138,70,0.9)',
    fog: { color: 0x6d4036, near: 50, far: 150 },
    hemi: { sky: 0xcf9f96, ground: 0x51302a, intensity: 2.9 },
    sun: { color: 0xffad72, intensity: 3.6, position: [-24, 35, 18] },
    fill: { color: 0xa55b52, intensity: 1.0 },
    ground: 0x4b3a36,
    surround: 'cinder',
  },
  (box) => {
    box(0, -0.6, 0, 56, 1.2, 50, 'stone')
    box(-27, 4, 0, 2, 8, 50, 'dark')
    box(27, 4, 0, 2, 8, 50, 'dark')
    box(0, 4, -24, 54, 8, 2, 'dark')
    box(0, 4, 24, 54, 8, 2, 'dark')
    // Four broad steps make the central vent climbable.
    box(0, 0.5, 0, 14, 1, 14, 'stone')
    box(0, 1.5, 0, 11, 1, 11, 'stone')
    box(0, 2.5, 0, 8, 1, 8, 'stone')
    box(0, 3.5, 0, 5, 1, 5, 'dark')
    box(0, 4.5, 0, 2.8, 1, 2.8, 'dark')
    box(0, 5.05, 0, 3.1, 0.12, 3.1, 'lava')
    stairway(box, 0, 9.4, 3.2, 'n', 2, 1.35, 0.65, 'dark')
    // West furnace block with a lit mouth.
    box(-18, 0.6, 8, 9, 1.2, 8, 'stone')
    box(-18, 3.6, 8, 6, 4.8, 6, 'teal')
    box(-18, 6.1, 8, 6.5, 0.3, 6.5, 'dark')
    box(-14.9, 2.5, 8, 0.12, 1.6, 3.8, 'lava', false)
    box(-17, 6.6, 8, 2, 3, 2, 'dark')
    box(-17, 8.15, 8, 2.5, 0.2, 2.5, 'lava', false)
    // East basalt column and its two landing ledges.
    box(17, 0.6, -9, 7, 1.2, 7, 'stone')
    box(17, 3.1, -9, 4, 5.2, 4, 'dark')
    box(17, 5.8, -9, 5, 0.3, 5, 'stone')
    box(17, 6.15, -9, 4.4, 0.16, 4.4, 'lava', false)
    box(13.7, 2.9, -9, 2.4, 0.3, 2.4, 'wood')
    box(20.2, 4.15, -9, 2.4, 0.3, 2.4, 'wood')
    // Obsidian bridge over the north channel.
    box(0, 3.2, -14, 24, 0.35, 2.6, 'dark')
    box(-11, 1.6, -14, 1.2, 3.2, 1.2, 'stone')
    box(11, 1.6, -14, 1.2, 3.2, 1.2, 'stone')
    stairway(box, -14.5, -14, 2.4, 'e', 4, 1.25, 0.65, 'dark')
    stairway(box, 14.5, -14, 2.4, 'w', 4, 1.25, 0.65, 'dark')
    // Lava pools and glowing cracks at the edges.
    for (const [x, z, w, d] of [[-18, 20, 8, 4], [19, 20, 7, 4], [-20, -20, 6, 5], [20, -20, 7, 4]]) {
      box(x, 0.035, z, w, 0.07, d, 'lava', false)
      box(x, 0.16, z, w + 0.5, 0.2, d + 0.5, 'dark', false)
    }
    box(0, 0.03, 14, 16, 0.05, 0.18, 'lava', false)
    box(-7, 0.03, 14, 0.18, 0.05, 8, 'lava', false)
    // Chimneys and broken pillars.
    for (const [x, z, h] of [[-10, -6, 4.5], [9, 7, 5.8], [-7, 18, 3.4], [6, -20, 4.2]]) {
      box(x, h / 2, z, 1.8, h, 1.8, 'dark')
      box(x, h + 0.08, z, 2.1, 0.16, 2.1, 'lava', false)
    }
    for (const [x, z] of [[-22, 2], [22, 4], [-14, -2], [13, 2]]) {
      box(x, 0.6, z, 2.6, 1.2, 2.6, 'wood')
      box(x, 1.25, z, 2.8, 0.1, 2.8, 'lava', false)
    }
  },
  [
    { x: -24, y: 0, z: 20, yaw: -0.8 },
    { x: 24, y: 0, z: -20, yaw: 2.3 },
    { x: -24, y: 0, z: -22, yaw: -1.57 },
    { x: 24, y: 0, z: 22, yaw: 2.4 },
    { x: 0, y: 0, z: -22, yaw: Math.PI },
    { x: 0, y: 0, z: 21, yaw: 0 },
    { x: -14, y: 0, z: 2, yaw: -1.57 },
    { x: 14, y: 0, z: 4, yaw: 1.57 },
  ],
  [
    [-23, 17], [-16, 18], [-8, 19], [8, 19], [17, 17], [23, 11],
    [23, 0], [22, -14], [13, -21], [0, -22], [-13, -21], [-23, -15],
    [-24, -4], [-19, 6], [-12, 10], [-9, 5], [9, 5], [12, 10],
    [19, 6], [9, -9], [5, -13], [-5, -13], [-9, -9], [-20, -13], [20, -12],
  ],
  [],
)

// A bright cloud temple: stepped towers, a sky bridge and floating islands.
const skyhold = make(
  'skyhold',
  'Skyhold',
  '06',
  'Cloud temple · sky bridges',
  {
    palette: {
      stone: 0x6d8b9d,
      teal: 0x2f687c,
      wood: 0x7c512f,
      dark: 0x2b4a5a,
      trim: 0xe8cf9e,
      snow: 0xffffff,
      ice: 0xb7deec,
      lava: 0xffb066,
      neon: 0x9fe8ff,
      gold: 0xf0d18a,
    },
    sky: ['#5796c9', '#9dcbe4', '#e7f3f9', '#f7f1df'],
    glow: 'rgba(255,250,226,0.95)',
    fog: { color: 0xd8e7eb, near: 80, far: 195 },
    hemi: { sky: 0xd9ecf6, ground: 0x8ca6b4, intensity: 1.9 },
    sun: { color: 0xffe9bf, intensity: 2.5, position: [28, 54, 18] },
    fill: { color: 0x79aaba, intensity: 0.5 },
    ground: 0xb2c8cf,
    surround: 'skyhold',
  },
  (box) => {
    box(0, -0.6, 0, 60, 1.2, 54, 'stone')
    box(-29, 1.5, 0, 2, 3, 54, 'snow')
    box(29, 1.5, 0, 2, 3, 54, 'snow')
    box(0, 1.5, -26, 58, 3, 2, 'snow')
    box(0, 1.5, 26, 58, 3, 2, 'snow')
    // Twin stone pylons, each with a long exterior stair to its top deck.
    for (const x of [-12, 12]) {
      box(x, 2.6, 0, 4, 5.2, 4, 'stone')
      box(x, 5.35, 0, 6.4, 0.3, 6.4, 'teal')
      box(x, 5.55, 0, 6, 0.12, 6, 'gold', false)
      box(x, 1.5, 0, 4.4, 0.12, 4.4, 'gold', false)
      box(x, 3.6, 0, 4.4, 0.12, 4.4, 'gold', false)
      box(x, 5.0, 0, 4.4, 0.12, 4.4, 'gold', false)
      stairway(box, x, 13.5, 2.4, 'n', 8, 1.15, 0.65, 'wood')
    }
    box(0, 5.35, 0, 20, 0.3, 2.4, 'trim')
    box(0, 5.5, 0, 19, 0.1, 1.7, 'gold', false)
    box(-9, 2.8, 0, 0.8, 4.4, 0.8, 'stone')
    box(9, 2.8, 0, 0.8, 4.4, 0.8, 'stone')
    // A third pinnacle rises over the south lane.
    box(0, 0.65, 17, 6, 1.3, 6, 'stone')
    box(0, 1.65, 17, 4.4, 0.35, 4.4, 'wood')
    box(0, 2.8, 17, 3.2, 0.3, 3.2, 'stone')
    box(0, 3.95, 17, 2.4, 0.3, 2.4, 'trim')
    stairway(box, -5, 17, 2.2, 'e', 2, 1.25, 0.64, 'wood')
    // Floating stepping stones form a second route to the bridge.
    for (const [x, y, z] of [[-6, 0.7, 9], [-3, 1.4, 7], [0, 2.1, 9], [3, 2.8, 7], [6, 3.5, 9]]) {
      box(x, y, z, 2.2, 0.3, 2.2, 'ice')
      box(x, y - 0.55, z, 1.1, 0.8, 1.1, 'stone')
    }
    // A low central dais and ceremonial arches.
    box(0, 0.3, -1, 5, 0.6, 5, 'stone')
    box(0, 0.62, -1, 5.4, 0.12, 5.4, 'trim')
    for (const x of [-3.4, 3.4]) {
      box(x, 1.8, -1, 0.45, 3.6, 0.45, 'stone')
      box(x, 3.65, -1, 1.4, 0.25, 0.7, 'gold', false)
    }
    // Cloud banks sit outside the playable lane.
    for (const [x, y, z, w] of [[-23, 8, 18, 12], [22, 10, -16, 14], [-20, 13, -20, 10], [19, 6, 20, 9]]) {
      box(x, y, z, w, 1.3, 4, 'snow', false)
      box(x + 2, y + 0.7, z + 1, w * 0.6, 0.9, 3, 'snow', false)
    }
  },
  [
    { x: -25, y: 0, z: 21, yaw: -0.8 },
    { x: 25, y: 0, z: -21, yaw: 2.3 },
    { x: -25, y: 0, z: -22, yaw: -1.57 },
    { x: 25, y: 0, z: 21, yaw: 2.4 },
    { x: 0, y: 0, z: -24, yaw: Math.PI },
    { x: 0, y: 0, z: 23, yaw: 0 },
    { x: -20, y: 0, z: 2, yaw: -1.57 },
    { x: 20, y: 0, z: 2, yaw: 1.57 },
  ],
  [
    [-24, 19], [-15, 20], [-5, 21], [5, 21], [15, 20], [23, 13],
    [24, 2], [23, -12], [15, -21], [5, -22], [-5, -22], [-15, -21],
    [-23, -12], [-24, 0], [-18, 9], [-15, 2], [-8, 12], [8, 12],
    [15, 2], [18, 9], [8, -9], [0, -8], [-8, -9], [-10, 16], [10, 16],
  ],
  [],
)

// A midnight rooftop district: fire escapes, billboards and a neon sky bridge.
const neon = make(
  'neon',
  'Neon',
  '07',
  'Rooftop district · night lights',
  {
    palette: {
      stone: 0x2c3048,
      teal: 0x206d79,
      wood: 0x3a304d,
      dark: 0x111324,
      trim: 0xdaf4ff,
      snow: 0x7086a4,
      ice: 0x6d90bd,
      lava: 0xff4f8b,
      neon: 0x2de2ff,
      gold: 0xffcc66,
    },
    sky: ['#080a1a', '#191b48', '#4b2b68', '#2b1a3d'],
    glow: 'rgba(255,78,168,0.7)',
    fog: { color: 0x221c3d, near: 52, far: 155 },
    hemi: { sky: 0x6f8dcc, ground: 0x2a2038, intensity: 2.0 },
    sun: { color: 0x9bb8ff, intensity: 2.4, position: [-30, 40, -22] },
    fill: { color: 0xff5f9e, intensity: 1.0 },
    ground: 0x1b1e30,
    surround: 'neon',
  },
  (box) => {
    box(0, -0.6, 0, 56, 1.2, 50, 'stone')
    box(-27, 2, 0, 2, 4, 50, 'dark')
    box(27, 2, 0, 2, 4, 50, 'dark')
    box(0, 2, -24, 54, 4, 2, 'dark')
    box(0, 2, 24, 54, 4, 2, 'dark')
    // West and east rooftops, each with an outdoor stair.
    box(-18, 2, 8, 12, 4, 10, 'stone')
    box(-18, 4.15, 8, 12.6, 0.3, 10.6, 'dark')
    box(-18, 4.35, 8, 12.2, 0.12, 10.2, 'teal', false)
    stairway(box, -10.5, 4, 2.2, 's', 6, 1.25, 0.7, 'dark')
    box(18, 3, -7, 12, 6, 10, 'stone')
    box(18, 6.15, -7, 12.6, 0.3, 10.6, 'dark')
    box(18, 6.35, -7, 12.2, 0.12, 10.2, 'lava', false)
    stairway(box, 10.7, -10, 2.2, 's', 9, 1.2, 0.68, 'dark')
    // A long bridge joins the roofs. Two side pads ease the height change.
    box(0, 4.8, -2, 26, 0.3, 2.4, 'dark')
    box(0, 4.98, -2, 26, 0.08, 1.6, 'neon', false)
    box(-12.8, 4.15, -2, 2.4, 0.3, 2.4, 'wood')
    box(12.8, 5.45, -2, 2.4, 0.3, 2.4, 'wood')
    box(-18, 1.2, -2, 1.2, 2.4, 1.2, 'dark')
    box(18, 1.2, -2, 1.2, 2.4, 1.2, 'dark')
    // Central neon sign tower and a lower service block.
    box(0, 0.8, 12, 8, 1.6, 8, 'stone')
    box(0, 2.1, 12, 6, 1, 6, 'dark')
    box(0, 3.1, 12, 4, 1, 4, 'stone')
    box(0, 4.7, 12, 0.8, 2.2, 0.8, 'dark')
    box(0, 5.9, 12, 7, 1.5, 0.25, 'lava', false)
    box(0, 4.9, 12, 6, 0.35, 0.12, 'neon', false)
    for (const x of [-13, 13]) {
      box(x, 1.1, 16, 6, 2.2, 7, 'stone')
      box(x, 2.3, 16, 6.3, 0.2, 7.3, 'dark')
      box(x, 2.55, 16, 6, 0.35, 7, 'teal', false)
    }
    // Glowing window strips and rooftop signs.
    for (const [x, z, w, h] of [[-18, 2.9, 10, 0.18], [18, -2.1, 9, 0.18], [-18, 8, 0.18, 6], [18, -7, 0.18, 5]]) {
      box(x, 2.7, z, w, h, 0.08, 'neon', false)
      box(x + 1.2, 4.2, z, w * 0.35, 0.12, 0.08, 'lava', false)
    }
    for (const [x, z, c] of [[-18, 8.2, 'lava'], [-13, 8.2, 'neon'], [18, -7.2, 'neon'], [13, -7.2, 'lava']] as [number, number, BoxMaterial][]) {
      box(x, 4.8, z, 4, 1.2, 0.12, c, false)
    }
    // Rooftop vents and antennae.
    for (const [x, z] of [[-21, 12], [-15, 4], [21, -11], [15, -4]]) {
      box(x, 4.8, z, 1.6, 1.2, 1.6, 'dark')
      box(x, 5.55, z, 1.8, 0.16, 1.8, 'neon', false)
    }
  },
  [
    { x: -24, y: 0, z: 20, yaw: -0.8 },
    { x: 24, y: 0, z: -20, yaw: 2.3 },
    { x: -24, y: 0, z: -20, yaw: -1.57 },
    { x: 24, y: 0, z: 20, yaw: 2.4 },
    { x: 0, y: 0, z: -22, yaw: Math.PI },
    { x: 0, y: 0, z: 21, yaw: 0 },
    { x: -24, y: 0, z: 2, yaw: -1.57 },
    { x: 24, y: 0, z: 2, yaw: 1.57 },
  ],
  [
    [-23, 18], [-15, 19], [-7, 19], [6, 19], [15, 19], [23, 13],
    [23, 2], [22, -13], [14, -20], [3, -21], [-8, -20], [-17, -18],
    [-24, -10], [-24, 0], [-8, 8], [-4, 5], [4, 5], [8, 8],
    [0, 2], [8, -8], [-8, -8], [-14, 0], [14, 0], [0, 17],
  ],
  [],
)

// A bright island cove: a wooden pier, cliff steps and a spiral lighthouse.
const lagoon = make(
  'lagoon',
  'Lagoon',
  '08',
  'Island cove · cliff climb',
  {
    palette: {
      stone: 0xd6c197,
      teal: 0x2b8d88,
      wood: 0x8c5d3c,
      dark: 0x25424a,
      trim: 0xf7e8c8,
      snow: 0xeef7f3,
      ice: 0x9fe0e1,
      lava: 0xff8a5a,
      neon: 0x7de0d0,
      gold: 0xd9b36a,
    },
    sky: ['#3f97b7', '#8ad0d7', '#f2e4c1', '#dcb782'],
    glow: 'rgba(255,246,214,0.96)',
    fog: { color: 0xcfe4dc, near: 68, far: 175 },
    hemi: { sky: 0xe9fbff, ground: 0xc7a877, intensity: 2.6 },
    sun: { color: 0xfff0c8, intensity: 3.2, position: [30, 50, -18] },
    fill: { color: 0x94d4ce, intensity: 0.7 },
    ground: 0xd8c89e,
    surround: 'lagoon',
  },
  (box) => {
    box(0, -0.6, 0, 58, 1.2, 52, 'stone')
    box(-28, 2.5, 0, 2, 5, 52, 'stone')
    box(28, 2.5, 0, 2, 5, 52, 'stone')
    box(0, 2.5, -25, 56, 5, 2, 'stone')
    box(0, 2.5, 25, 56, 5, 2, 'stone')
    // A shallow turquoise lagoon with a long timber pier.
    box(0, 0.035, -7, 28, 0.07, 18, 'ice', false)
    box(0, 0.06, -7, 26, 0.08, 16, 'teal', false)
    box(0, 0.09, -7, 23, 0.04, 13, 'ice', false)
    box(0, 0.45, 10, 3.2, 0.3, 18, 'wood')
    box(0, 0.65, 10, 3.6, 0.12, 18.4, 'trim')
    stairway(box, 0, 19.2, 3.2, 'n', 1, 1.4, 0.72, 'wood')
    for (const z of [2, 6, 10, 14, 18]) {
      box(-1.6, 0.25, z, 0.3, 0.5, 0.3, 'dark')
      box(1.6, 0.25, z, 0.3, 0.5, 0.3, 'dark')
    }
    // West cliff: four broad layers, each one jump above the last. Every upper
    // layer is shifted north so a two-metre ledge stays open below it.
    box(-20, 0.6, -8, 10, 1.2, 10, 'stone')
    box(-20, 1.8, -9.5, 9, 1.2, 9, 'stone')
    box(-20, 3, -11, 8, 1.2, 8, 'stone')
    box(-20, 4.2, -12.5, 7, 1.2, 7, 'stone')
    box(-20, 4.95, -12.5, 7.2, 0.3, 7.2, 'trim')
    box(-20, 5.35, -16.3, 7.2, 0.55, 0.3, 'wood', false)
    box(-20, 5.35, -8.7, 7.2, 0.55, 0.3, 'wood', false)
    // The lighthouse has a ring of staggered outer ledges.
    box(18, 0.6, -14, 6, 1.2, 6, 'stone')
    box(18, 4.5, -14, 4, 9, 4, 'snow')
    box(18, 1.3, -14, 4.2, 0.25, 4.2, 'trim')
    box(12.5, 0.35, -18.9, 1.4, 0.7, 3, 'stone')
    box(13.9, 0.7, -18.9, 1.4, 1.4, 3, 'stone')
    box(18, 1.4, -18.9, 3.2, 0.3, 3.2, 'wood')
    box(21.2, 2.6, -18.9, 3.2, 0.3, 3.2, 'wood')
    box(21.2, 3.8, -14, 3.2, 0.3, 3.2, 'wood')
    box(18, 5.0, -10.8, 3.2, 0.3, 3.2, 'wood')
    box(14.8, 6.2, -14, 3.2, 0.3, 3.2, 'wood')
    box(18, 7.4, -18.9, 3.2, 0.3, 3.2, 'wood')
    box(21.2, 8.7, -14, 3.2, 0.3, 3.2, 'wood')
    box(18, 8.9, -14, 3.4, 1.5, 3.4, 'trim')
    box(18, 9.8, -14, 3.8, 0.3, 3.8, 'dark')
    box(18, 10.1, -14, 2.4, 0.5, 2.4, 'neon', false)
    box(18, 0.4, -18.9, 2.4, 0.8, 2.4, 'wood')
    // A broken boat and scattered crates on the east beach.
    box(19, 0.55, 14, 8, 1.1, 3.4, 'wood')
    box(19, 1.2, 14, 6.8, 0.8, 2.4, 'wood')
    box(19, 0.15, 14, 8.4, 0.3, 3.8, 'dark', false)
    box(22, 0.9, 10, 2.2, 1.8, 2.2, 'wood')
    box(-13, 0.5, 18, 3.2, 1, 3.2, 'wood')
    // Palms: curved trunks, broad leaves.
    for (const [x, z] of [[-23, 18], [23, 19], [-24, -20], [13, 20]]) {
      box(x, 1.9, z, 0.55, 3.8, 0.55, 'wood')
      box(x, 3.9, z, 0.5, 2.2, 0.5, 'wood')
      for (let n = 0; n < 5; n++) {
        const a = (n / 5) * Math.PI * 2
        box(x + Math.sin(a) * 1.45, 5.25, z + Math.cos(a) * 1.45, 3, 0.14, 0.8, 'teal', false)
      }
    }
    box(-7, 0.2, 4, 5, 0.4, 0.9, 'wood', false)
    box(7, 0.2, 4, 5, 0.4, 0.9, 'wood', false)
  },
  [
    { x: -24, y: 0, z: 20, yaw: -0.8 },
    { x: 24, y: 0, z: -20, yaw: 2.3 },
    { x: -24, y: 0, z: -22, yaw: -1.57 },
    { x: 24, y: 0, z: 22, yaw: 2.4 },
    { x: 0, y: 0, z: -23, yaw: Math.PI },
    { x: 0, y: 0, z: 22, yaw: 0 },
    { x: 22, y: 0, z: 17, yaw: 2.4 },
    { x: 10, y: 0, z: -19, yaw: 2.8 },
  ],
  [
    [-23, 17], [-16, 18], [-8, 19], [7, 19], [15, 18], [23, 13],
    [23, 2], [22, -10], [22, -20], [12, -21], [2, -21], [-8, -20],
    [-15, -19], [-24, -16], [-24, -4], [-16, -2], [-8, 0], [8, 0],
    [16, 0], [9, 8], [-9, 8], [7, 13], [-14, 8], [24, -2], [0, 14],
  ],
  [],
)

// A sunset canyon of layered mesas, a stone arch and a rope bridge.
const canyon = make(
  'canyon',
  'Canyon',
  '09',
  'Red mesa · layered climb',
  {
    palette: {
      stone: 0xc46f45,
      teal: 0x8a4a39,
      wood: 0x7a4a2e,
      dark: 0x3b2320,
      trim: 0xffc78a,
      snow: 0xe3b49a,
      ice: 0xbf8a73,
      lava: 0xff6a33,
      neon: 0xff9a6a,
      gold: 0xe0a85a,
    },
    sky: ['#6d3b70', '#b7675a', '#e8a06d', '#e6bd8c'],
    glow: 'rgba(255,178,120,0.9)',
    fog: { color: 0xd19a76, near: 66, far: 178 },
    hemi: { sky: 0xf2c6b2, ground: 0x8b4d38, intensity: 2.4 },
    sun: { color: 0xffbc84, intensity: 3.1, position: [-34, 40, 22] },
    fill: { color: 0xb47d93, intensity: 0.65 },
    ground: 0xba7650,
    surround: 'canyon',
  },
  (box) => {
    box(0, -0.6, 0, 58, 1.2, 52, 'stone')
    box(-28, 3, 0, 2, 6, 52, 'teal')
    box(28, 3, 0, 2, 6, 52, 'teal')
    box(0, 3, -25, 56, 6, 2, 'teal')
    box(0, 3, 25, 56, 6, 2, 'teal')
    // The central arch: two towers, a high span and a stair on the south.
    box(-7, 2.5, 0, 4, 5, 4, 'stone')
    box(7, 2.5, 0, 4, 5, 4, 'stone')
    box(0, 4.65, 0, 18, 0.4, 2.4, 'wood')
    box(0, 4.92, 0, 18, 0.12, 1.7, 'trim')
    stairway(box, 0, 9.5, 3, 'n', 6, 1.3, 0.7, 'stone')
    box(0, 4.35, 2.45, 3, 0.3, 2.8, 'wood')
    box(-7, 5.1, 3.5, 2.8, 0.3, 2.8, 'wood')
    box(7, 5.1, -3.5, 2.8, 0.3, 2.8, 'wood')
    // Corner mesas step up in three broad terraces.
    for (const [x, z] of [[-20, 14], [20, -14]]) {
      box(x, 0.6, z, 10, 1.2, 10, 'stone')
      box(x, 1.8, z, 7, 1.2, 7, 'stone')
      box(x, 3, z, 4, 1.2, 4, 'stone')
      box(x, 3.7, z, 4.2, 0.22, 4.2, 'trim')
      box(x, 4.4, z, 0.5, 2.2, 0.5, 'wood', false)
    }
    // A second, lighter bridge at the north end.
    box(0, 3.5, -13, 16, 0.3, 2, 'wood')
    box(0, 3.7, -13, 16, 0.08, 1.2, 'trim', false)
    box(-7, 1.7, -13, 0.8, 3.4, 0.8, 'stone')
    box(7, 1.7, -13, 0.8, 3.4, 0.8, 'stone')
    // Rock outcrops, strata and cover.
    for (const [x, z, w, h, d] of [[-11, -6, 4, 2.4, 5], [12, 7, 5, 1.8, 4], [-12, 19, 3, 1.4, 3], [13, -20, 4, 1.6, 3]]) {
      box(x, h / 2, z, w, h, d, 'stone')
      box(x, h + 0.06, z, w * 0.8, 0.12, d * 0.8, 'trim', false)
    }
    for (const y of [0.8, 1.6, 2.4, 3.2]) {
      box(-25, y, 0, 0.2, 0.08, 50, 'trim', false)
      box(25, y, 0, 0.2, 0.08, 50, 'trim', false)
    }
    for (const [x, z] of [[-14, 10], [14, -10], [-9, -17], [10, 18]]) {
      box(x, 0.45, z, 2.6, 0.9, 2.6, 'wood')
      box(x, 1.45, z, 2.2, 1.1, 2.2, 'wood')
    }
  },
  [
    { x: -25, y: 0, z: 20, yaw: -0.8 },
    { x: 25, y: 0, z: -21, yaw: 2.3 },
    { x: -25, y: 0, z: -22, yaw: -1.57 },
    { x: 25, y: 0, z: 21, yaw: 2.4 },
    { x: 0, y: 0, z: -23, yaw: Math.PI },
    { x: 0, y: 0, z: 22, yaw: 0 },
    { x: -17, y: 0, z: 0, yaw: -1.57 },
    { x: 17, y: 0, z: 0, yaw: 1.57 },
  ],
  [
    [-24, 18], [-17, 19], [-9, 20], [7, 20], [16, 19], [24, 12],
    [24, 2], [23, -12], [15, -21], [5, -22], [-6, -21], [-16, -19],
    [-24, -13], [-24, -3], [-13, 5], [-13, -4], [13, 4], [13, -5],
    [18, 9], [-18, -9], [7, 8], [-7, -8], [0, 8], [0, -8], [8, 12],
  ],
  [],
)

// A living forest: climb the trunks, cross between the canopies.
const grove = make(
  'grove',
  'Grove',
  '10',
  'Forest canopy · tree bridges',
  {
    palette: {
      stone: 0x8e9a7a,
      teal: 0x406b4f,
      wood: 0x6b4b32,
      dark: 0x253a2a,
      trim: 0xdce8b8,
      snow: 0xe8f0dc,
      ice: 0xb7d6c7,
      lava: 0xffa05a,
      neon: 0x9bff9a,
      gold: 0xd8c27a,
    },
    sky: ['#5a8292', '#a5c6a7', '#e9e2bd', '#cab184'],
    glow: 'rgba(255,246,196,0.9)',
    fog: { color: 0xc4d0af, near: 62, far: 170 },
    hemi: { sky: 0xdff1de, ground: 0x63523d, intensity: 2.5 },
    sun: { color: 0xffe9b0, intensity: 2.9, position: [-18, 44, 30] },
    fill: { color: 0x8bbb91, intensity: 0.7 },
    ground: 0x6c7a55,
    surround: 'grove',
  },
  (box) => {
    box(0, -0.6, 0, 58, 1.2, 52, 'stone')
    box(-28, 2, 0, 2, 4, 52, 'teal')
    box(28, 2, 0, 2, 4, 52, 'teal')
    box(0, 2, -25, 56, 4, 2, 'teal')
    box(0, 2, 25, 56, 4, 2, 'teal')
    // Four ancient trees. Stumps spiral around each trunk to the canopy.
    for (const [x, z] of [[-16, 10], [10, 10], [16, -10], [-10, -10]]) {
      box(x, 3.5, z, 3, 7, 3, 'wood')
      box(x, 7.1, z, 3.4, 0.3, 3.4, 'dark')
      box(x, 5.15, z, 8, 0.4, 8, 'teal')
      box(x, 7.4, z, 5, 0.35, 5, 'teal')
      box(x, 7.75, z, 4.4, 0.12, 4.4, 'trim', false)
      for (let n = 1; n <= 4; n++) {
        const side = n % 2 === 0 ? 1 : -1
        box(x + side * 3.1, (n * 0.75) / 2, z + (n % 4 < 2 ? 1.5 : -1.5), 1.9, n * 0.75, 1.9, 'wood')
      }
      box(x + 3.4, 3.1, z, 2.4, 0.3, 2.4, 'wood')
      box(x - 3.4, 3.85, z, 2.4, 0.3, 2.4, 'wood')
      box(x, 4.6, z + 3.4, 2.4, 0.3, 2.4, 'wood')
      box(x, 5.35, z - 3.4, 2.4, 0.3, 2.4, 'wood')
      box(x, 8.2, z, 3.2, 0.3, 3.2, 'teal', false)
    }
    // Two outside stairs make the canopy reachable without pixel-perfect jumps.
    stairway(box, -16, 21, 2.4, 'n', 7, 0.95, 0.65, 'wood')
    stairway(box, -10, -21, 2.4, 's', 7, 0.95, 0.65, 'wood')
    // Canopy bridges connect the two northern and two southern trees.
    box(-3, 5.0, 10, 24, 0.35, 2.2, 'wood')
    box(-3, 5.18, 10, 24, 0.08, 1.4, 'trim', false)
    box(3, 5.0, -10, 24, 0.35, 2.2, 'wood')
    box(3, 5.18, -10, 24, 0.08, 1.4, 'trim', false)
    box(-16, 5.4, 10, 0.4, 1.2, 2.2, 'dark', false)
    box(10, 5.4, 10, 0.4, 1.2, 2.2, 'dark', false)
    // A mossy stone shrine in the middle, with a jumpable roof.
    box(0, 1, 0, 8, 2, 8, 'stone')
    box(0, 2.2, 0, 7, 0.4, 7, 'trim')
    box(0, 3.05, 0, 5, 1.3, 5, 'stone')
    box(0, 3.8, 0, 6, 0.3, 6, 'teal')
    box(0, 4.0, 0, 5.4, 0.12, 5.4, 'trim', false)
    stairway(box, 0, 7.2, 2.4, 'n', 3, 1.25, 0.7, 'stone')
    // Roots, mushrooms and undergrowth.
    for (const [x, z, w, d] of [[-22, 2, 7, 2], [20, 16, 8, 2], [-8, 20, 6, 2], [7, -21, 7, 2], [-21, -16, 4, 6], [21, -2, 4, 7]]) {
      box(x, 0.25, z, w, 0.5, d, 'wood')
    }
    for (const [x, z] of [[-22, 18], [22, 20], [-20, -20], [20, -20], [-6, 16], [5, -15]]) {
      box(x, 0.5, z, 0.25, 1, 0.25, 'trim', false)
      box(x, 1.05, z, 1.5, 0.25, 1.5, 'lava', false)
      box(x, 1.2, z, 0.9, 0.3, 0.9, 'gold', false)
    }
    for (let n = 0; n < 7; n++) {
      const x = -24 + n * 8, z = -22 + (n % 2) * 3
      box(x, 0.8, z, 1.6, 1.6, 1.6, 'teal', false)
      box(x, 1.7, z, 1.1, 0.3, 1.1, 'trim', false)
    }
  },
  [
    { x: -24, y: 0, z: 20, yaw: -0.8 },
    { x: 24, y: 0, z: -21, yaw: 2.3 },
    { x: -24, y: 0, z: -21, yaw: -1.57 },
    { x: 24, y: 0, z: 21, yaw: 2.4 },
    { x: 0, y: 0, z: -23, yaw: Math.PI },
    { x: 0, y: 0, z: 22, yaw: 0 },
    { x: -23, y: 0, z: 0, yaw: -1.57 },
    { x: 24, y: 0, z: 3, yaw: 1.57 },
  ],
  [
    [-24, 18], [-16, 19], [-7, 20], [6, 20], [16, 19], [24, 12],
    [24, 2], [23, -12], [16, -21], [6, -22], [-7, -21], [-17, -19],
    [-24, -12], [-24, -2], [-20, 6], [-9, 6], [0, 7], [9, 6],
    [20, 6], [9, -6], [0, -6], [-9, -6], [-20, -6], [13, 13], [-13, 13],
  ],
  [],
)

export const MAP_IDS: MapId[] = ['quarry', 'foundry', 'ridge', 'shiro', 'cinder', 'skyhold', 'neon', 'lagoon', 'canyon', 'grove']
export const MAPS: Record<MapId, MapDefinition> = { quarry, foundry, ridge, shiro, cinder, skyhold, neon, lagoon, canyon, grove }
export const DEFAULT_MAP: MapId = 'quarry'
export const isMapId = (value: unknown): value is MapId =>
  typeof value === 'string' && MAP_IDS.includes(value as MapId)
