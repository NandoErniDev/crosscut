import type { Weapon } from './physics'

export type ModeId = 'dm' | 'tdm' | 'instagib'
export type ModeDefinition = {
  id: ModeId
  name: string
  short: string
  tagline: string
  menu: string
  killLimit: number
  roundSeconds: number
  teams: boolean
  bots: number
  weapon?: Weapon
  oneShot?: boolean
}

export const MODES: Record<ModeId, ModeDefinition> = {
  dm: {
    id: 'dm',
    name: 'Deathmatch',
    short: 'Free-for-all',
    tagline: 'First to 25 kills',
    menu: 'Solo deathmatch',
    killLimit: 25,
    roundSeconds: 240,
    teams: false,
    bots: 5,
  },
  tdm: {
    id: 'tdm',
    name: 'Team deathmatch',
    short: 'Team',
    tagline: 'First team to 40',
    menu: 'Team deathmatch',
    killLimit: 40,
    roundSeconds: 300,
    teams: true,
    bots: 5,
  },
  instagib: {
    id: 'instagib',
    name: 'One shot',
    short: 'One shot',
    tagline: 'Sniper · one hit kills',
    menu: 'Solo one shot',
    killLimit: 20,
    roundSeconds: 180,
    teams: false,
    bots: 5,
    weapon: 'sniper',
    oneShot: true,
  },
}

export const TEAM_NAMES: [string, string] = ['Amber', 'Tide']
export const TEAM_COLORS: [number, number] = [0xc9793f, 0x3f7898]
export const MODE_IDS: ModeId[] = ['dm', 'tdm', 'instagib']
export const DEFAULT_MODE: ModeId = 'dm'
export const isModeId = (value: unknown): value is ModeId =>
  typeof value === 'string' && MODE_IDS.includes(value as ModeId)
