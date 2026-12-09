import type { MapId } from './maps'
import type { ModeId } from './modes'
import type { Input } from './physics'
import type { Snapshot } from './protocol'

export const MAX_LOBBY_CODE = 100
export const MAX_LOBBY_MEMBERS = 8
export const MAX_LOBBY_BOTS = 5
export const BOT_NAMES = ['Flint', 'Mica', 'Slate', 'Onyx', 'Jasper']

export type LobbyMember = { id: string; name: string }
export type LobbyStatus = 'lobby' | 'playing'
export type LobbyState = {
  type: 'lobby'
  code: string
  hostId: string
  mapId: MapId
  modeId: ModeId
  bots: number
  status: LobbyStatus
  members: LobbyMember[]
}
export type ClientMessage =
  | { type: 'settings'; mapId: MapId; modeId: ModeId; bots: number }
  | { type: 'start' }
  | { type: 'input'; input: Input }
  | { type: 'leave' }
export type ServerMessage =
  | { type: 'welcome'; id: string; code: string }
  | LobbyState
  | { type: 'started'; snapshot: Snapshot }
  | { type: 'snapshot'; snapshot: Snapshot }
  | { type: 'error'; message: string }

export const cleanLobbyCode = (value: string | null | undefined) =>
  (value ?? '').trim()
export const validLobbyCode = (code: string) =>
  code.length >= 1 &&
  code.length <= MAX_LOBBY_CODE &&
  !/[\u0000-\u001f\u007f]/.test(code)
export const cleanPlayerName = (value: string | null | undefined) => {
  const name = (value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, 20)
  return name || 'Player'
}
