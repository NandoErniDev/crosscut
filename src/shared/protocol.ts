import type { Body, Gun, Weapon } from './physics'
import type { MapId } from './maps'
import type { ModeId } from './modes'
import type { Vec3 } from './world'
export type Player = Body & {
  id: string
  name: string
  yaw: number
  pitch: number
  health: number
  kills: number
  deaths: number
  weapon: Weapon
  ammo: number
  mags: Record<Gun, number>
  lastHit: number
  reloadUntil: number
  respawnAt: number
  protectedUntil: number
  ack: number
  bot: boolean
  team: number
  shot: number
}
export type GameEvent =
  | {
      type: 'shot'
      id: string
      from: Vec3
      to: Vec3
      weapon: Weapon
      hit?: string
      head?: boolean
    }
  | {
      type: 'kill'
      killer: string
      victim: string
      weapon: Weapon
      head: boolean
    }
  | { type: 'rocket'; id: string; from: Vec3; dir: Vec3 }
  | { type: 'explosion'; at: Vec3; radius: number }
  | { type: 'round'; winner: string | null; team?: number }
export type Snapshot = {
  type: 'snapshot'
  time: number
  roundEnds: number
  restartAt: number
  roundId: string
  mode: ModeId
  mapId: MapId
  scoreLimit: number
  teamScores: [number, number] | null
  players: Player[]
  events: GameEvent[]
}
export type Stats = {
  kills: number
  deaths: number
  wins: number
  matches: number
}
export const emptyStats = (): Stats => ({
  kills: 0,
  deaths: 0,
  wins: 0,
  matches: 0,
})
