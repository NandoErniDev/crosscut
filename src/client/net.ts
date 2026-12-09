import type { MapId } from '../shared/maps'
import type { ModeId } from '../shared/modes'
import type { ClientMessage, LobbyState, ServerMessage } from '../shared/multiplayer'
import type { Input } from '../shared/physics'
import type { Snapshot } from '../shared/protocol'

// The game uses the local lobby Worker in development and the deployed Worker
// on the live site. The URL stays inside the client; invite links only show the
// code.
const local = ['localhost', '127.0.0.1'].includes(location.hostname)
export const LOBBY_WS = local
  ? 'ws://127.0.0.1:8787/ws'
  : 'wss://crosscut-lobby.7zkmjsh8gj.workers.dev/ws'

export type LobbyHandlers = {
  onWelcome: (id: string, code: string) => void
  onLobby: (lobby: LobbyState) => void
  onStarted: (snapshot: Snapshot) => void
  onSnapshot: (snapshot: Snapshot) => void
  onError: (message: string) => void
  onClose: () => void
}

export class LobbySocket {
  private ws?: WebSocket
  private closedByUs = false
  private errorShown = false
  private handlers: LobbyHandlers

  constructor(handlers: LobbyHandlers) {
    this.handlers = handlers
  }

  connect(
    code: string,
    name: string,
    create: boolean,
    mapId: MapId,
    modeId: ModeId,
  ) {
    const url = new URL(LOBBY_WS)
    url.searchParams.set('code', code)
    url.searchParams.set('name', name)
    url.searchParams.set('create', create ? '1' : '0')
    if (create) {
      url.searchParams.set('map', mapId)
      url.searchParams.set('mode', modeId)
    }
    let ws: WebSocket
    try {
      ws = new WebSocket(url.toString())
    } catch {
      this.handlers.onError('Cannot reach the lobby server.')
      return
    }
    this.ws = ws
    ws.addEventListener('message', (event) => {
      if (typeof event.data !== 'string') return
      let message: ServerMessage
      try {
        message = JSON.parse(event.data) as ServerMessage
      } catch {
        return
      }
      if (!message || typeof message.type !== 'string') return
      if (message.type === 'welcome') {
        this.handlers.onWelcome(message.id, message.code)
      } else if (message.type === 'lobby') {
        this.handlers.onLobby(message)
      } else if (message.type === 'started') {
        this.handlers.onStarted(message.snapshot)
      } else if (message.type === 'snapshot') {
        this.handlers.onSnapshot(message.snapshot)
      } else if (message.type === 'error') {
        this.errorShown = true
        this.handlers.onError(message.message)
      }
    })
    ws.addEventListener('close', () => {
      if (!this.closedByUs && !this.errorShown) this.handlers.onClose()
    })
    ws.addEventListener('error', () => {
      // A close event follows and carries the visible error.
    })
  }

  private send(message: ClientMessage) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return
    try {
      this.ws.send(JSON.stringify(message))
    } catch {
      // The close event reports the lost connection.
    }
  }

  settings(mapId: MapId, modeId: ModeId, bots: number) {
    this.send({ type: 'settings', mapId, modeId, bots })
  }

  start() {
    this.send({ type: 'start' })
  }

  input(input: Input) {
    this.send({ type: 'input', input })
  }

  leave() {
    this.closedByUs = true
    this.send({ type: 'leave' })
    try {
      this.ws?.close(1000, 'Left the lobby')
    } catch {
      // Already closed.
    }
  }

  close() {
    this.closedByUs = true
    try {
      this.ws?.close(1000, 'Closed')
    } catch {
      // Already closed.
    }
  }
}
