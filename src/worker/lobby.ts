import { Game } from '../shared/game'
import { DEFAULT_MAP, isMapId, type MapId } from '../shared/maps'
import { DEFAULT_MODE, MODES, isModeId, type ModeId } from '../shared/modes'
import {
  BOT_NAMES,
  MAX_LOBBY_BOTS,
  MAX_LOBBY_MEMBERS,
  cleanLobbyCode,
  cleanPlayerName,
  validLobbyCode,
  type ClientMessage,
  type LobbyState,
  type ServerMessage,
} from '../shared/multiplayer'
import { validInput } from '../shared/physics'
import { setActiveMap } from '../shared/world'

const SNAPSHOT_EVERY = 3
const LOBBY_RETURN_MS = 9000
const TICK_MS = 1000 / 60

export interface Env {
  LOBBIES: DurableObjectNamespace
}

type Member = {
  id: string
  name: string
  ws: WebSocket
  windowStart: number
  windowCount: number
}

export class Lobby {
  private members = new Map<string, Member>()
  private code = ''
  private hostId = ''
  private mapId: MapId = DEFAULT_MAP
  private modeId: ModeId = DEFAULT_MODE
  private bots = 3
  private status: 'lobby' | 'playing' = 'lobby'
  private game?: Game
  private timer?: ReturnType<typeof setInterval>
  private ticks = 0
  private endAt = 0
  private state: DurableObjectState
  private env: Env

  constructor(state: DurableObjectState, env: Env) {
    this.state = state
    this.env = env
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('Expected a WebSocket', { status: 426 })
    const url = new URL(request.url)
    const code = cleanLobbyCode(url.searchParams.get('code'))
    if (!validLobbyCode(code)) return this.reject('Invalid lobby code.')
    if (!this.code) this.code = code
    if (this.code !== code) return this.reject('Invalid lobby code.')
    if (this.status === 'playing')
      return this.reject('This lobby is already playing.')
    const create = url.searchParams.get('create') === '1'
    if (create && this.members.size > 0)
      return this.reject('That code is already in use.')
    if (!create && this.members.size === 0)
      return this.reject('No lobby has that code.')
    if (this.members.size >= MAX_LOBBY_MEMBERS)
      return this.reject('This lobby is full.')
    if (create) {
      const map = cleanLobbyCode(url.searchParams.get('map'))
      const mode = cleanLobbyCode(url.searchParams.get('mode'))
      this.mapId = isMapId(map) ? map : DEFAULT_MAP
      this.modeId = isModeId(mode) ? mode : DEFAULT_MODE
      this.bots = 3
      this.status = 'lobby'
      this.endAt = 0
    }

    const pair = new WebSocketPair()
    const client = pair[0]
    const server = pair[1]
    server.accept()
    const id = crypto.randomUUID()
    const member: Member = {
      id,
      name: cleanPlayerName(url.searchParams.get('name')),
      ws: server,
      windowStart: Date.now(),
      windowCount: 0,
    }
    this.members.set(id, member)
    if (!this.hostId) this.hostId = id
    server.addEventListener('message', (event) => this.onMessage(id, event.data))
    server.addEventListener('close', () => this.removeMember(id))
    server.addEventListener('error', () => this.removeMember(id))
    this.send(member, { type: 'welcome', id, code: this.code })
    this.broadcastLobby()
    return new Response(null, { status: 101, webSocket: client } as ResponseInit)
  }

  private reject(message: string): Response {
    const pair = new WebSocketPair()
    const client = pair[0]
    const server = pair[1]
    server.accept()
    this.sendRaw(server, { type: 'error', message })
    setTimeout(() => {
      try {
        server.close(1008, message)
      } catch {
        // Already closed.
      }
    }, 60)
    return new Response(null, { status: 101, webSocket: client } as ResponseInit)
  }

  private send(member: Member, message: ServerMessage) {
    this.sendRaw(member.ws, message)
  }

  private sendRaw(ws: WebSocket, message: ServerMessage) {
    try {
      ws.send(JSON.stringify(message))
    } catch {
      // The close event removes the member.
    }
  }

  private broadcast(message: ServerMessage) {
    const data = JSON.stringify(message)
    for (const member of this.members.values()) {
      try {
        member.ws.send(data)
      } catch {
        // The close event removes the member.
      }
    }
  }

  private lobbyState(): LobbyState {
    return {
      type: 'lobby',
      code: this.code,
      hostId: this.hostId,
      mapId: this.mapId,
      modeId: this.modeId,
      bots: this.bots,
      status: this.status,
      members: [...this.members.values()].map(({ id, name }) => ({ id, name })),
    }
  }

  private broadcastLobby() {
    this.broadcast(this.lobbyState())
  }

  private onMessage(id: string, data: unknown) {
    const member = this.members.get(id)
    if (!member || typeof data !== 'string' || data.length > 12000) return
    const now = Date.now()
    if (now - member.windowStart > 1000) {
      member.windowStart = now
      member.windowCount = 0
    }
    member.windowCount++
    if (member.windowCount > 240) return
    let message: ClientMessage
    try {
      message = JSON.parse(data) as ClientMessage
    } catch {
      return
    }
    if (!message || typeof message !== 'object' || typeof message.type !== 'string')
      return
    if (message.type === 'leave') {
      this.leaveMember(id)
      return
    }
    if (message.type === 'input') {
      if (this.status !== 'playing' || !this.game || !validInput(message.input))
        return
      this.game.enqueue(id, [message.input])
      return
    }
    if (id !== this.hostId || this.status !== 'lobby') return
    if (message.type === 'settings') {
      if (!isMapId(message.mapId) || !isModeId(message.modeId)) return
      const bots = Math.floor(Number(message.bots))
      if (!Number.isFinite(bots)) return
      const nextBots = Math.max(0, Math.min(MAX_LOBBY_BOTS, bots))
      if (
        this.mapId === message.mapId &&
        this.modeId === message.modeId &&
        this.bots === nextBots
      )
        return
      this.mapId = message.mapId
      this.modeId = message.modeId
      this.bots = nextBots
      this.broadcastLobby()
      return
    }
    if (message.type === 'start') this.startGame()
  }

  private startGame() {
    if (this.status !== 'lobby' || this.members.size === 0) return
    setActiveMap(this.mapId)
    const mode = MODES[this.modeId]
    this.game = new Game(this.modeId)
    const humans = [...this.members.values()]
    humans.forEach((member, index) =>
      this.game!.add(member.id, member.name, false, mode.teams ? index % 2 : -1),
    )
    for (let index = 0; index < this.bots; index++)
      this.game.add(
        `bot-${index}`,
        BOT_NAMES[index],
        true,
        mode.teams ? (humans.length + index) % 2 : -1,
      )
    this.status = 'playing'
    this.ticks = 0
    this.endAt = 0
    this.broadcast({ type: 'started', snapshot: this.game.snapshot() })
    this.stopTimer()
    this.timer = setInterval(() => this.tick(), TICK_MS)
  }

  private tick() {
    if (this.status !== 'playing' || !this.game) return
    if (this.game.restartAt) {
      if (!this.endAt) this.endAt = Date.now() + LOBBY_RETURN_MS
      if (Date.now() >= this.endAt) this.backToLobby()
      return
    }
    this.game.tick()
    this.ticks++
    if (this.game.restartAt) {
      this.endAt = Date.now() + LOBBY_RETURN_MS
      this.broadcast({ type: 'snapshot', snapshot: this.game.snapshot() })
      return
    }
    if (this.ticks % SNAPSHOT_EVERY === 0)
      this.broadcast({ type: 'snapshot', snapshot: this.game.snapshot() })
  }

  private backToLobby() {
    this.stopTimer()
    this.game = undefined
    this.status = 'lobby'
    this.ticks = 0
    this.endAt = 0
    this.broadcastLobby()
  }

  private removeMember(id: string) {
    const member = this.members.get(id)
    if (!member) return
    this.members.delete(id)
    try {
      member.ws.close(1000, 'Left the lobby')
    } catch {
      // Already closed.
    }
    if (this.hostId === id)
      this.hostId = this.members.keys().next().value ?? ''
    if (this.members.size === 0) {
      this.shutdown()
      return
    }
    if (this.status === 'playing') this.game?.remove(id)
    else this.broadcastLobby()
  }

  private leaveMember(id: string) {
    this.removeMember(id)
  }

  private shutdown() {
    this.stopTimer()
    this.game = undefined
    this.status = 'lobby'
    this.hostId = ''
    this.ticks = 0
    this.endAt = 0
  }

  private stopTimer() {
    if (this.timer !== undefined) {
      clearInterval(this.timer)
      this.timer = undefined
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/health')
      return new Response(JSON.stringify({ ok: true }), {
        headers: {
          'content-type': 'application/json',
          'access-control-allow-origin': '*',
        },
      })
    if (url.pathname !== '/ws') return new Response('Not found', { status: 404 })
    const code = cleanLobbyCode(url.searchParams.get('code'))
    if (!validLobbyCode(code))
      return new Response('Invalid lobby code', { status: 400 })
    return env.LOBBIES.get(env.LOBBIES.idFromName(code)).fetch(request)
  },
} satisfies ExportedHandler<Env>
