import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/inter'
import './style.css'
import { World } from './scene'
import { Sound } from './audio'
import { DT, idleInput, WEAPONS, weaponOrder, type Input, type Weapon } from '../shared/physics'
import { DEFAULT_MAP, MAP_IDS, MAPS, isMapId, type MapId } from '../shared/maps'
import {
  DEFAULT_MODE,
  MODE_IDS,
  MODES,
  TEAM_NAMES,
  isModeId,
  type ModeId,
} from '../shared/modes'
import type { Player, Snapshot } from '../shared/protocol'
import { SoloSession, readStats } from '../shared/session'
import { LobbySocket } from './net'
import {
  BOT_NAMES,
  MAX_LOBBY_BOTS,
  MAX_LOBBY_MEMBERS,
  cleanLobbyCode,
  validLobbyCode,
  type LobbyState,
} from '../shared/multiplayer'
const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T
const icon = (name: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({ arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="m6 6 12 12M6 18 18 6"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="m10 3-1 3-3 1-3 3v4l3 1 1 3 3 3h4l1-3 3-1 3-3v-4l-3-1-1-3-3-3z"/>', sound: '<path d="M11 4 5 9H2v6h3l6 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>', target: '<circle cx="12" cy="12" r="7"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>', user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>', chevron: '<path d="m9 5 7 7-7 7"/>', link: '<path d="m10 13 4-4m-7 6-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4 2 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(2 0)"/>' } as Record<string, string>)[name] ?? ''}</svg>`
const logo = `<svg class="brand-mark" viewBox="0 0 36 32" aria-hidden="true"><path d="m2 3 9 13-9 13h8l9-13L10 3zm14 0 9 13-9 13h8l9-13-9-13z" fill="currentColor"/></svg>`
$('app').innerHTML = `
 <div id="menu" class="menu">
  <header>${logo}<span class="wordmark">Crosscut</span><div class="header-right"><button id="statsButton" class="quiet">Your record</button></div></header>
  <main class="entry"><div class="eyebrow"><span class="live-dot"></span><span id="menuMode">Solo deathmatch</span></div><h1>Make<br>your mark.</h1><div class="play-panel"><div class="name-field">${icon('user')}<input id="nickname" maxlength="20" aria-label="Player name" placeholder="Your name" autocomplete="off" spellcheck="false"></div><button id="play" class="primary">Play now ${icon('arrow')}</button><button id="onlineButton" class="secondary">Play with friends ${icon('link')}</button></div><div class="setup"><div class="setup-row"><span>Map</span><div class="chips" id="mapOptions">${MAP_IDS.map((id) => `<button class="chip" data-map="${id}" title="${MAPS[id].blurb}">${MAPS[id].name}</button>`).join('')}</div></div><div class="setup-row"><span>Mode</span><div class="chips" id="modeOptions">${MODE_IDS.map((id) => `<button class="chip" data-mode="${id}">${MODES[id].short}</button>`).join('')}</div></div></div></main>
  <div class="map-caption"><span class="map-line"></span><div><span id="mapName">Quarry</span><small id="mapBlurb">First to 25</small></div><span class="map-number" id="mapNumber">01</span></div>
  <footer><button id="controls" class="quiet">${icon('target')} Controls</button><button id="settings" class="quiet">${icon('gear')} Settings</button></footer>
 </div>
 <div id="hud" hidden><div class="match-top"><span id="matchName">Quarry</span><div id="matchClock">4:00</div><span id="matchScore">0 / 25</span><span id="teamTag" class="team-tag" hidden></span></div><div class="connection"><span id="fps">— fps</span></div><div id="feed"></div><div id="crosshair"><i></i><i></i><i></i><i></i></div><div id="hitmarker"></div><div id="damage"></div><div id="lowHealth"></div><div id="killConfirm"></div><div id="respawn" hidden></div><div class="health"><span class="health-icon">+</span><span id="health">100</span><div class="health-track"><i id="healthBar"></i></div></div><div class="weapon"><div class="weapon-title"><span id="weaponName">Ak-47</span><kbd id="weaponKey">1</kbd></div><div id="ammo">30 <small>/ 30</small></div><div id="reloadProgress"><i></i></div></div><div id="weapons"></div><div id="scope" hidden><i class="scope-h"></i><i class="scope-v"></i><b class="scope-ring"></b></div><div class="game-bottom"><span id="speed"></span><span><kbd>tab</kbd> Score <kbd>esc</kbd> Menu</span></div><div id="lookHint" hidden>Click to look around</div></div>
 <div id="pause" class="scrim" hidden><section class="dialog compact"><div class="eyebrow">Crosscut</div><h2 id="pauseTitle">Paused.</h2><button id="resume" class="primary">Resume ${icon('arrow')}</button><button id="freeLook" class="secondary" hidden>Play without mouse capture</button><button id="pauseSettings" class="secondary">Settings</button><button id="leave" class="quiet">End match</button></section></div>
 <div id="scoreboard" class="scrim" hidden><section class="dialog score-dialog"><div class="dialog-heading"><div><div class="eyebrow" id="scoreLabel">Deathmatch</div><h2 id="scoreTitle">Quarry</h2></div><span id="roundCountdown"></span></div><div class="score-head"><span>Player</span><span>Kills</span><span>Deaths</span></div><div id="scoreRows"></div></section></div>
 <div id="modal" class="scrim" hidden><section class="dialog"><div class="dialog-heading"><h2 id="modalTitle"></h2><button id="modalClose" class="icon-button" aria-label="Close">${icon('close')}</button></div><div id="modalBody"></div></section></div>
 
 <div id="onlinePanel" class="scrim" hidden><section class="dialog lobby-dialog"><div class="dialog-heading"><div><div class="eyebrow">Multiplayer</div><h2 id="onlineTitle">Play with friends.</h2></div><button id="onlineClose" class="icon-button" aria-label="Close">${icon('close')}</button></div><div id="joinPane"><label class="lobby-field"><span>Lobby code</span><input id="lobbyCode" maxlength="100" placeholder="1 to 100 characters" autocomplete="off" spellcheck="false"></label><label class="lobby-field"><span>Your name</span><input id="lobbyName" maxlength="20" placeholder="Your name" autocomplete="off" spellcheck="false"></label><p class="lobby-hint">Create a lobby with your own code, or enter a friend's code.</p><div class="lobby-actions"><button id="createLobby" class="primary">Create lobby</button><button id="joinLobby" class="secondary">Join lobby</button></div><p id="joinError" class="lobby-error" hidden></p></div><div id="lobbyPane" hidden><div class="lobby-code-row"><div><span class="lobby-label">Lobby code</span><strong id="lobbyCodeView"></strong></div><button id="copyInvite" class="secondary compact-button">Copy invite link</button></div><input id="inviteLink" class="invite-link" readonly aria-label="Invite link"><div class="lobby-columns"><div><span class="lobby-label">Players <b id="lobbyCount"></b></span><div id="lobbyList" class="lobby-list"></div></div><div><span class="lobby-label">Match</span><div class="chips lobby-chips" id="lobbyMaps">${MAP_IDS.map((id) => `<button class="chip" data-lobby-map="${id}" title="${MAPS[id].blurb}">${MAPS[id].name}</button>`).join('')}</div><div class="chips lobby-chips" id="lobbyModes">${MODE_IDS.map((id) => `<button class="chip" data-lobby-mode="${id}">${MODES[id].short}</button>`).join('')}</div><div class="bots-row"><span>Bots</span><button id="botsMinus" class="bot-button" aria-label="Remove bot">−</button><b id="botsCount">3</b><button id="botsPlus" class="bot-button" aria-label="Add bot">+</button></div></div></div><p id="lobbyNote" class="lobby-note"></p><div class="lobby-actions"><button id="startMatch" class="primary">Start match</button><button id="leaveLobby" class="quiet">Leave lobby</button></div><p id="lobbyError" class="lobby-error" hidden></p></div><div id="onlineBusy" class="lobby-busy" hidden><span class="spinner"></span><span>Connecting…</span></div></section></div><div id="toast" role="status" hidden></div><div id="unsupported" hidden>Mouse & keyboard required</div>`
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]!,
  )
const weaponGlyph: Record<Weapon, string> = {
  rifle: '⌁',
  sniper: '✛',
  minigun: '⌸',
  rocket: '➤',
  knife: '／',
}
const canvas = $<HTMLCanvasElement>('world'),
  sound = new Sound()
let world: World
try {
  world = new World(canvas)
} catch {
  $('menu').hidden = true
  $('unsupported').textContent = 'WebGL is unavailable in this browser.'
  $('unsupported').hidden = false
  throw Error('WebGL unavailable')
}
const storage = {
  getItem(key: string) { try { return localStorage.getItem(key) } catch { return null } },
  setItem(key: string, value: string) { try { localStorage.setItem(key, value) } catch { toast('Browser storage is unavailable.') } },
}
let sensitivity = Number(storage.getItem('crosscut-sensitivity') ?? 1),
  volume = Number(storage.getItem('crosscut-volume') ?? 0.5),
  mapChoice: MapId = isMapId(storage.getItem('crosscut-map'))
    ? (storage.getItem('crosscut-map') as MapId)
    : DEFAULT_MAP,
  modeChoice: ModeId = isModeId(storage.getItem('crosscut-mode'))
    ? (storage.getItem('crosscut-mode') as ModeId)
    : DEFAULT_MODE
world.fov = Number(storage.getItem('crosscut-fov') ?? 85)
sound.setVolume(volume)
$<HTMLInputElement>('nickname').value =
  storage.getItem('crosscut-name') ?? ''
let selfId = 'you'
let session: SoloSession | undefined,
  local: Player | undefined,
  latest: Snapshot | undefined,
  previous: Snapshot | undefined,
  yaw = 0, pitch = 0,
  weapon: Weapon = 'rifle',
  fire = false, aim = false, reload = false,
  keys = new Set<string>(),
  accumulator = 0, hudClock = 0,
  lastSnapshotAt = 0, snapshotInterval = 50,
  frameCount = 0, fpsTime = 0, fps = 0,
  tab = false, lastReload = 0, lastRound = '',
  scoped = false,
  freeLook = false, captureFailed = false
let onlineSocket: LobbySocket | undefined,
  onlineState: LobbyState | undefined,
  onlinePlaying = false,
  onlinePaused = false,
  onlineSeq = 0,
  onlineConnecting = false
let errorTimer: ReturnType<typeof setTimeout> | undefined,
  killTimer: ReturnType<typeof setTimeout> | undefined
const weaponByKey: Record<string, Weapon> = {
  Digit1: 'rifle',
  Digit2: 'sniper',
  Digit3: 'minigun',
  Digit4: 'rocket',
  Digit5: 'knife',
}
$('weapons').innerHTML = weaponOrder
  .map(
    (w) =>
      `<div class="weapon-slot" data-weapon="${w}"><kbd>${WEAPONS[w].key}</kbd><span>${WEAPONS[w].short}</span></div>`,
  )
  .join('')
const slots = [...$('weapons').children] as HTMLElement[]
const active = () => !!session || onlinePlaying || onlineConnecting
const running = () =>
  onlinePlaying ? !onlinePaused : !!session && !session.paused
const forcedWeapon = () => MODES[latest?.mode ?? modeChoice].weapon
function refreshSetup(preview = false) {
  const map = MAPS[mapChoice],
    mode = MODES[modeChoice]
  for (const button of [...$('mapOptions').children] as HTMLElement[])
    button.classList.toggle('active', button.dataset.map === mapChoice)
  for (const button of [...$('modeOptions').children] as HTMLElement[])
    button.classList.toggle('active', button.dataset.mode === modeChoice)
  $('menuMode').textContent = mode.menu
  $('mapName').textContent = map.name
  $('mapBlurb').textContent = `${mode.tagline} · ${map.blurb}`
  $('mapNumber').textContent = map.number
  if (preview && world.mapId !== mapChoice) world.loadMap(mapChoice)
}
refreshSetup(true)

function toast(message: string) {
  $('toast').textContent = message
  $('toast').hidden = false
  if (errorTimer) clearTimeout(errorTimer)
  errorTimer = setTimeout(() => ($('toast').hidden = true), 4500)
}
const inviteLink = (code: string) =>
  `${location.origin}${location.pathname}?lobby=${encodeURIComponent(code)}`
function clearInviteParam() {
  if (new URLSearchParams(location.search).has('lobby'))
    history.replaceState(null, '', location.pathname)
}
function showJoinError(message = '') {
  onlineConnecting = false
  $('onlinePanel').hidden = false
  $('menu').hidden = false
  $('onlineBusy').hidden = true
  $('joinPane').hidden = false
  $('lobbyPane').hidden = true
  $('onlineTitle').textContent = 'Play with friends.'
  $('joinError').textContent = message
  $('joinError').hidden = !message
  for (const id of ['createLobby', 'joinLobby'])
    $<HTMLButtonElement>(id).disabled = false
}
function openOnline(prefill = '') {
  if (session || onlinePlaying) return
  onlineState = undefined
  onlineConnecting = false
  $('onlinePanel').hidden = false
  $('menu').hidden = false
  $<HTMLInputElement>('lobbyName').value =
    $<HTMLInputElement>('nickname').value.trim()
  $<HTMLInputElement>('lobbyCode').value = prefill
  showJoinError()
  if (prefill) $<HTMLInputElement>('lobbyName').focus()
  else $<HTMLInputElement>('lobbyCode').focus()
}
function setOnlineBusy() {
  onlineConnecting = true
  $('onlinePanel').hidden = false
  $('menu').hidden = false
  $('joinPane').hidden = true
  $('lobbyPane').hidden = true
  $('joinError').hidden = true
  $('onlineBusy').hidden = false
  $('onlineTitle').textContent = 'Connecting…'
  for (const id of ['createLobby', 'joinLobby'])
    $<HTMLButtonElement>(id).disabled = true
}
function startOnline(create: boolean) {
  if (onlineConnecting) return
  const code = cleanLobbyCode($<HTMLInputElement>('lobbyCode').value)
  if (!validLobbyCode(code)) {
    showJoinError('Use a lobby code of 1 to 100 characters.')
    return
  }
  const name =
    $<HTMLInputElement>('lobbyName').value.trim().slice(0, 20) || 'Player'
  storage.setItem('crosscut-name', name)
  $<HTMLInputElement>('nickname').value = name
  onlineState = undefined
  onlineSocket?.close()
  onlineSocket = undefined
  setOnlineBusy()
  onlineSocket = new LobbySocket({
    onWelcome(id) {
      selfId = id
    },
    onLobby(lobby) {
      handleLobby(lobby)
    },
    onStarted(snapshot) {
      enterOnlineMatch(snapshot)
    },
    onSnapshot(snapshot) {
      if (onlinePlaying) receive(snapshot)
    },
    onError(message) {
      onlineSocket = undefined
      if (onlinePlaying || onlineState) leaveOnline(message)
      else showJoinError(message)
    },
    onClose() {
      onlineSocket = undefined
      if (onlinePlaying || onlineState)
        leaveOnline('The connection to the lobby was lost.')
      else showJoinError('Cannot reach the lobby server.')
    },
  })
  onlineSocket.connect(code, name, create, mapChoice, modeChoice)
}
function handleLobby(lobby: LobbyState) {
  const returning = onlinePlaying
  onlineState = lobby
  onlineConnecting = false
  $('onlineBusy').hidden = true
  if (returning) {
    onlinePlaying = false
    onlinePaused = false
    local = undefined
    latest = previous = undefined
    clearInput()
    if (document.pointerLockElement) document.exitPointerLock()
    canvas.classList.remove('playing')
    for (const id of ['hud', 'pause', 'scoreboard', 'modal', 'scope', 'lookHint'])
      $(id).hidden = true
    world.updatePlayers([], '')
  }
  if (world.mapId !== lobby.mapId) world.loadMap(lobby.mapId)
  $('onlinePanel').hidden = false
  $('menu').hidden = false
  $('joinPane').hidden = true
  $('lobbyPane').hidden = false
  $('onlineTitle').textContent = 'Lobby'
  renderLobby()
}
function renderLobby() {
  const lobby = onlineState
  if (!lobby) return
  const host = lobby.hostId === selfId
  const hostName = lobby.members.find((m) => m.id === lobby.hostId)?.name ?? 'Host'
  $('lobbyCodeView').textContent = lobby.code
  $<HTMLInputElement>('inviteLink').value = inviteLink(lobby.code)
  $('lobbyCount').textContent = `${lobby.members.length}/${MAX_LOBBY_MEMBERS}`
  $('lobbyList').innerHTML =
    lobby.members
      .map((member) => {
        const tags = [
          member.id === lobby.hostId ? 'Host' : '',
          member.id === selfId ? 'You' : '',
        ]
          .filter(Boolean)
          .join(' · ')
        return `<div class="lobby-member ${member.id === selfId ? 'self' : ''}"><span>${esc(member.name)}</span><small>${tags}</small></div>`
      })
      .join('') +
    BOT_NAMES.slice(0, lobby.bots)
      .map(
        (name) =>
          `<div class="lobby-member bot"><span>${esc(name)}</span><small>Bot</small></div>`,
      )
      .join('')
  $('botsCount').textContent = String(lobby.bots)
  for (const button of [...$('lobbyMaps').children] as HTMLButtonElement[]) {
    button.classList.toggle('active', button.dataset.lobbyMap === lobby.mapId)
    button.disabled = !host
  }
  for (const button of [...$('lobbyModes').children] as HTMLButtonElement[]) {
    button.classList.toggle('active', button.dataset.lobbyMode === lobby.modeId)
    button.disabled = !host
  }
  $<HTMLButtonElement>('botsMinus').disabled = !host || lobby.bots <= 0
  $<HTMLButtonElement>('botsPlus').disabled = !host || lobby.bots >= MAX_LOBBY_BOTS
  $<HTMLButtonElement>('startMatch').disabled = !host
  $('startMatch').textContent = host ? 'Start match' : 'Waiting for host'
  $('lobbyNote').textContent = host
    ? 'You are the host. Add bots, pick an arena and start.'
    : `Waiting for ${hostName} to start.`
  $('lobbyError').hidden = true
}
function updateLobbySettings(
  patch: Partial<Pick<LobbyState, 'mapId' | 'modeId' | 'bots'>>,
) {
  const lobby = onlineState
  if (!lobby || lobby.hostId !== selfId) return
  const next = { ...lobby, ...patch }
  onlineState = next
  renderLobby()
  onlineSocket?.settings(next.mapId, next.modeId, next.bots)
}
function enterMatch(snapshot: Snapshot) {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  clearInput()
  lastSnapshotAt = performance.now()
  snapshotInterval = 50
  latest = snapshot
  previous = snapshot
  local = snapshot.players.find((p) => p.id === selfId)
  if (!local) return
  yaw = local.yaw
  pitch = local.pitch
  weapon = MODES[snapshot.mode].weapon ?? 'rifle'
  lastRound = snapshot.roundId
  lastReload = 0
  onlineSeq = 0
  hudClock = 0
  scoped = false
  freeLook = false
  captureFailed = false
  world.reload = 0
  world.kick = 0
  $('feed').innerHTML = ''
  $('killConfirm').className = ''
  $('damage').className = ''
  $('hitmarker').className = ''
  $('respawn').hidden = true
  $('scope').hidden = true
  $('scoreboard').hidden = true
  $('pause').hidden = true
  $('modal').hidden = true
  $('lookHint').hidden = true
  $('pauseTitle').textContent = 'Paused.'
  $('leave').textContent = 'End match'
  $('menu').hidden = true
  $('onlinePanel').hidden = true
  $('hud').hidden = false
  displayHud()
}
function enterOnlineMatch(snapshot: Snapshot) {
  onlinePlaying = true
  onlinePaused = false
  onlineConnecting = false
  if (onlineState) onlineState = { ...onlineState, status: 'playing' }
  $('onlineBusy').hidden = true
  if (world.mapId !== snapshot.mapId) world.loadMap(snapshot.mapId)
  enterMatch(snapshot)
  $('lookHint').hidden = false
}
function leaveOnline(message?: string) {
  const socket = onlineSocket
  onlineSocket = undefined
  socket?.leave()
  onlineState = undefined
  onlinePlaying = false
  onlinePaused = false
  onlineConnecting = false
  onlineSeq = 0
  selfId = 'you'
  local = undefined
  latest = previous = undefined
  freeLook = false
  captureFailed = false
  clearInput()
  if (document.pointerLockElement) document.exitPointerLock()
  canvas.classList.remove('playing')
  if (world.mapId !== mapChoice) world.loadMap(mapChoice)
  world.updatePlayers([], '')
  $('menu').hidden = false
  for (const id of [
    'hud', 'pause', 'scoreboard', 'modal', 'scope', 'lookHint', 'onlinePanel',
  ])
    $(id).hidden = true
  $('pauseTitle').textContent = 'Paused.'
  $('leave').textContent = 'End match'
  clearInviteParam()
  if (message) toast(message)
}
function closeOnlinePanel() {
  if (onlineSocket || onlineState || onlinePlaying) {
    leaveOnline()
    return
  }
  $('onlinePanel').hidden = true
  onlineConnecting = false
  $('menu').hidden = false
  clearInviteParam()
}
function clearInput() {
  keys.clear()
  fire = aim = reload = tab = false
  accumulator = 0
}
function pause() {
  if (onlinePlaying) {
    onlinePaused = true
    clearInput()
    $('pauseTitle').textContent = 'Menu.'
    $('leave').textContent = 'Leave lobby'
    $('pause').hidden = false
    $('scoreboard').hidden = true
    $('scope').hidden = !(scoped = false)
    $('lookHint').hidden = true
    canvas.classList.remove('playing')
    if (document.pointerLockElement) document.exitPointerLock()
    return
  }
  if (!session) return
  session.paused = true
  session.save()
  freeLook = false
  clearInput()
  $('pauseTitle').textContent = 'Paused.'
  $('leave').textContent = 'End match'
  $('pause').hidden = false
  $('scoreboard').hidden = true
  $('scope').hidden = !(scoped = false)
  canvas.classList.remove('playing')
  if (document.pointerLockElement) document.exitPointerLock()
}
function resume(capture = true) {
  if (onlinePlaying) {
    clearInput()
    sound.start()
    onlinePaused = false
    freeLook = !capture || captureFailed
    $('pause').hidden = true
    $('modal').hidden = true
    canvas.classList.add('playing')
    return
  }
  if (!session) return
  clearInput()
  sound.start()
  session.paused = false
  freeLook = !capture
  $('pause').hidden = true
  $('modal').hidden = true
  canvas.classList.add('playing')
}
function captureError() {
  captureFailed = true
  if (onlinePlaying) {
    freeLook = true
    onlinePaused = false
    $('pause').hidden = true
    $('modal').hidden = true
    canvas.classList.add('playing')
    toast('Mouse capture is unavailable here. You can still play in this window.')
    return
  }
  if (!session) return
  pause()
  $('freeLook').hidden = false
  toast('Mouse capture is unavailable here. You can still play in this window.')
}
function lock() {
  if (captureFailed) { resume(false); return }
  sound.start()
  try {
    const result = canvas.requestPointerLock()
    if (result) result.catch(captureError)
  } catch { captureError() }
}
function start() {
  if (session || onlinePlaying) return
  const name = $<HTMLInputElement>('nickname').value.trim() || 'You'
  storage.setItem('crosscut-name', name)
  selfId = 'you'
  if (world.mapId !== mapChoice) world.loadMap(mapChoice)
  session = new SoloSession(name, storage, {
    mapId: mapChoice,
    modeId: modeChoice,
  })
  enterMatch(session.game.snapshot())
  lock()
}
function leave() {
  if (onlinePlaying || onlineState || onlineSocket) {
    leaveOnline()
    return
  }
  session?.finish()
  session = undefined
  selfId = 'you'
  local = undefined
  latest = previous = undefined
  freeLook = false
  captureFailed = false
  clearInput()
  if (document.pointerLockElement) document.exitPointerLock()
  canvas.classList.remove('playing')
  $('lookHint').hidden = true
  $('pauseTitle').textContent = 'Paused.'
  $('leave').textContent = 'End match'
  $('menu').hidden = false
  for (const id of ['hud', 'pause', 'scoreboard', 'modal', 'scope'])
    $(id).hidden = true
  world.updatePlayers([], '')
}
function receive(s: Snapshot) {
  const p = s.players.find((p) => p.id === selfId)
  if (!p) return
  const now = performance.now()
  if (lastSnapshotAt)
    snapshotInterval = Math.max(33, Math.min(120, now - lastSnapshotAt))
  lastSnapshotAt = now
  previous = latest
  latest = s
  const respawned = local && local.health <= 0 && p.health > 0
  const round = lastRound !== s.roundId
  const wasAlive = local && local.health > 0
  if (respawned || round) {
    yaw = p.yaw
    pitch = p.pitch
    weapon = MODES[s.mode].weapon ?? 'rifle'
    world.kick = 0
    previous = s
    clearInput()
  }
  lastRound = s.roundId
  if (local && p.health < local.health) {
    $('damage').classList.remove('flash')
    void $('damage').offsetWidth
    $('damage').classList.add('flash')
  }
  local = p
  if (p.reloadUntil && lastReload !== p.reloadUntil) {
    lastReload = p.reloadUntil
    sound.reload()
  }
  for (const e of s.events) {
    world.event(e, selfId)
    if (e.type === 'shot') {
      if (e.id === selfId) {
        world.shot(e.weapon)
        sound.weapon(e.weapon)
      } else {
        const d = local
          ? Math.hypot(e.from.x - local.x, e.from.z - local.z)
          : 100
        if (d < 34) sound.weapon(e.weapon, true)
      }
      if (e.id === selfId && e.hit) {
        sound.hit()
        $('hitmarker').className = e.head ? 'head hit' : 'hit'
        setTimeout(() => ($('hitmarker').className = ''), 120)
      }
    }
    if (e.type === 'rocket') {
      if (e.id === selfId) sound.rocket()
      else if (local && Math.hypot(e.from.x - local.x, e.from.z - local.z) < 40)
        sound.rocket(true)
    }
    if (e.type === 'explosion') {
      const d = local ? Math.hypot(e.at.x - local.x, e.at.z - local.z) : 999
      if (d < 48) sound.explosion(d > 16)
    }
    if (e.type === 'kill') {
      const killer = s.players.find((p) => p.id === e.killer)?.name ?? 'Player',
        victim = s.players.find((p) => p.id === e.victim)?.name ?? 'Player'
      const item = document.createElement('div')
      item.className = 'feed-item' + (e.killer === selfId ? ' yours' : '')
      item.innerHTML = `<span>${esc(killer)}</span><span class="feed-weapon">${weaponGlyph[e.weapon]}</span><span>${esc(victim)}</span>`
      $('feed').prepend(item)
      while ($('feed').children.length > 4) $('feed').lastChild?.remove()
      setTimeout(() => item.remove(), 4500)
      if (e.killer === selfId) {
        sound.kill()
        $('killConfirm').textContent = (e.head ? 'Headshot · ' : '') + victim
        $('killConfirm').className = 'visible'
        if (killTimer) clearTimeout(killTimer)
        killTimer = setTimeout(() => ($('killConfirm').className = ''), 1700)
      }
    }
  }
  if (wasAlive && p.health === 0) {
    fire = aim = false
    keys.clear()
  }
  $('respawn').hidden = p.health > 0 || !!s.restartAt
  updateScore()
}
function modal(title: string, body: string) {
  pause()
  $('modalTitle').textContent = title
  $('modalBody').innerHTML = body
  $('modal').hidden = false
  $('modalClose').focus()
}
function settings() {
  modal(
    'Settings',
    `<label class="setting"><span>Sensitivity</span><output id="sensitivityValue">${sensitivity.toFixed(2)}</output><input id="sensitivityInput" type="range" min="0.3" max="2.5" step=".05" value="${sensitivity}"></label><label class="setting"><span>Field of view</span><output id="fovValue">${world.fov}°</output><input id="fovInput" type="range" min="70" max="105" step="1" value="${world.fov}"></label><label class="setting"><span>Volume</span><output id="volumeValue">${Math.round(volume * 100)}%</output><input id="volumeInput" type="range" min="0" max="1" step=".05" value="${volume}"></label>`,
  )
  $<HTMLInputElement>('sensitivityInput').oninput = (e) => {
    sensitivity = Number((e.target as HTMLInputElement).value)
    $('sensitivityValue').textContent = sensitivity.toFixed(2)
    storage.setItem('crosscut-sensitivity', String(sensitivity))
  }
  $<HTMLInputElement>('fovInput').oninput = (e) => {
    world.fov = Number((e.target as HTMLInputElement).value)
    $('fovValue').textContent = world.fov + '°'
    storage.setItem('crosscut-fov', String(world.fov))
  }
  $<HTMLInputElement>('volumeInput').oninput = (e) => {
    volume = Number((e.target as HTMLInputElement).value)
    sound.setVolume(volume)
    $('volumeValue').textContent = Math.round(volume * 100) + '%'
    storage.setItem('crosscut-volume', String(volume))
  }
}
$('settings').onclick = settings
$('pauseSettings').onclick = settings
$('controls').onclick = () =>
  modal(
    'Controls',
    `<dl class="controls-list">${[
      ['Move', 'w a s d'],
      ['Look', 'Mouse'],
      ['Fire', 'Left click'],
      ['Aim / scope', 'Right click'],
      ['Jump / bunny hop', 'Hold space'],
      ['Reload', 'r'],
      ['Weapon', forcedWeapon() ? 'Sniper only' : '1 2 3 4 5 · wheel'],
      ['Recenter view', 'v'],
      ['Score', 'tab'],
      ['Menu', 'esc'],
    ]
      .map(([label, key]) => `<div><dt>${label}</dt><dd>${key}</dd></div>`)
      .join('')}</dl>`,
  )
$('modalClose').onclick = () => {
  $('modal').hidden = true
}
$('statsButton').onclick = () => {
  const s = readStats(storage)
  modal(
    'Your record',
    s
      ? `<div class="stats-grid">${[
          ['Wins', s.wins],
          ['Kills', s.kills],
          ['Deaths', s.deaths],
          ['Matches', s.matches],
        ]
          .map(
            ([label, value]) =>
              `<div><strong>${value}</strong><span>${label}</span></div>`,
          )
          .join('')}</div><p class="record-note">Saved in this browser</p>`
      : '<p>No matches yet.</p>',
  )
}
$('play').onclick = start
$('onlineButton').onclick = () => openOnline()
$('onlineClose').onclick = closeOnlinePanel
$('leaveLobby').onclick = () => leaveOnline()
$('createLobby').onclick = () => startOnline(true)
$('joinLobby').onclick = () => startOnline(false)
$('lobbyCode').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startOnline(false)
})
$('lobbyName').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startOnline(false)
})
$('lobbyMaps').onclick = (e) => {
  const button = (e.target as HTMLElement).closest<HTMLElement>('[data-lobby-map]')
  const id = button?.dataset.lobbyMap
  if (isMapId(id)) updateLobbySettings({ mapId: id })
}
$('lobbyModes').onclick = (e) => {
  const button = (e.target as HTMLElement).closest<HTMLElement>('[data-lobby-mode]')
  const id = button?.dataset.lobbyMode
  if (isModeId(id)) updateLobbySettings({ modeId: id })
}
$('botsMinus').onclick = () =>
  updateLobbySettings({ bots: Math.max(0, (onlineState?.bots ?? 0) - 1) })
$('botsPlus').onclick = () =>
  updateLobbySettings({
    bots: Math.min(MAX_LOBBY_BOTS, (onlineState?.bots ?? 0) + 1),
  })
$('startMatch').onclick = () => {
  if (!onlineState || onlineState.hostId !== selfId) return
  $<HTMLButtonElement>('startMatch').disabled = true
  $('startMatch').textContent = 'Starting…'
  onlineSocket?.start()
  setTimeout(() => {
    if (onlineState?.status === 'lobby') renderLobby()
  }, 2500)
}
$('copyInvite').onclick = async () => {
  const code = onlineState?.code
  if (!code) return
  const link = inviteLink(code)
  try {
    await navigator.clipboard.writeText(link)
    toast('Invite link copied.')
  } catch {
    const input = $<HTMLInputElement>('inviteLink')
    input.focus()
    input.select()
    try {
      document.execCommand('copy')
      toast('Invite link copied.')
    } catch {
      toast('Copy the link below.')
    }
  }
}
$('inviteLink').onclick = () =>
  $<HTMLInputElement>('inviteLink').select()
$('mapOptions').onclick = (e) => {
  const button = (e.target as HTMLElement).closest<HTMLElement>('[data-map]')
  const id = button?.dataset.map
  if (!isMapId(id)) return
  mapChoice = id
  storage.setItem('crosscut-map', id)
  refreshSetup(true)
}
$('modeOptions').onclick = (e) => {
  const button = (e.target as HTMLElement).closest<HTMLElement>('[data-mode]')
  const id = button?.dataset.mode
  if (!isModeId(id)) return
  modeChoice = id
  storage.setItem('crosscut-mode', id)
  refreshSetup()
}
$('resume').onclick = lock
$('freeLook').onclick = () => resume(false)
$('leave').onclick = leave
window.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement | null
  if (target && typeof target.matches === 'function' && target.matches('input,textarea'))
    return
  if (active() && ['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault()
  if (e.code === 'Escape') {
    $('modal').hidden = true
    if (!$('onlinePanel').hidden && !onlinePlaying) {
      closeOnlinePanel()
      return
    }
    pause()
    return
  }
  if (!running()) return
  if (e.code === 'Tab') { tab = true; updateScore() }
  keys.add(e.code)
  if (weaponByKey[e.code] && !forcedWeapon())
    weapon = weaponByKey[e.code]
  if (e.code === 'KeyR') reload = true
  if (e.code === 'KeyV') pitch = 0
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (e.code === 'Tab') { tab = false; updateScore() }
})
window.addEventListener('blur', pause)
window.addEventListener('pagehide', () => {
  session?.save()
  onlineSocket?.leave()
})
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) resume()
  else if (running() && !freeLook) pause()
})
canvas.addEventListener('mousemove', (e) => {
  if (!running() || (!document.pointerLockElement && !freeLook)) return
  const scale = 0.002 * sensitivity * (scoped ? 0.42 : 1)
  // Pointer lock can deliver one huge movement on the first event; without a
  // cap that single spike pins the camera at the sky.
  const mx = Math.max(-140, Math.min(140, e.movementX))
  const my = Math.max(-140, Math.min(140, e.movementY))
  yaw -= mx * scale
  pitch = Math.max(-1.48, Math.min(1.48, pitch - my * scale))
  yaw = ((((yaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI
})
canvas.addEventListener('mouseleave', () => { if (freeLook) { fire = aim = false } })
canvas.addEventListener('mousedown', (e) => {
  if (!running()) return
  if (onlinePlaying && !document.pointerLockElement && !freeLook) {
    lock()
    return
  }
  if (e.button === 0) fire = true
  if (e.button === 2) aim = true
})
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) fire = false
  if (e.button === 2) aim = false
})
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
canvas.addEventListener('wheel', (e) => {
  if (running()) {
    e.preventDefault()
    if (!forcedWeapon()) {
      const i = weaponOrder.indexOf(weapon)
      weapon =
        weaponOrder[
          (i + (e.deltaY > 0 ? 1 : weaponOrder.length - 1)) % weaponOrder.length
        ]
    }
  }
}, { passive: false })
function updateScore() {
  const s = latest
  if (!s) return
  $('scoreboard').hidden = !running() || !(tab || s.restartAt)
  if ($('scoreboard').hidden) return
  const mode = MODES[s.mode],
    map = MAPS[s.mapId],
    score = s.teamScores,
    team = score ? (score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1) : -1,
    ranked = [...s.players].sort(
      (a, b) =>
        (score ? a.team - b.team : 0) ||
        b.kills - a.kills ||
        a.deaths - b.deaths,
    )
  $('scoreLabel').textContent = s.restartAt ? 'Round complete' : mode.name
  $('scoreTitle').textContent = s.restartAt
    ? score
      ? team === -1
        ? 'Draw.'
        : `${TEAM_NAMES[team as 0 | 1]} wins`
      : ranked[0]?.kills
        ? ranked[0].id === selfId
          ? 'Your round.'
          : ranked[0].name + ' wins'
        : 'Good warm-up.'
    : score
      ? `${map.name} · ${TEAM_NAMES[0]} ${score[0]}–${score[1]} ${TEAM_NAMES[1]}`
      : map.name
  $('roundCountdown').textContent = s.restartAt
    ? (onlinePlaying ? 'Lobby in ' : 'Next round in ') +
      Math.max(0, Math.ceil(s.restartAt - s.time))
    : ''
  $('scoreRows').innerHTML = ranked
    .map(
      (p, n) =>
        `<div class="score-row ${p.id === selfId ? 'self' : ''}"><span><b>${n + 1}</b>${score ? `<i class="team-dot team-${p.team}"></i>` : ''}${esc(p.name)}${p.bot ? '<small>Bot</small>' : ''}</span><span>${p.kills}</span><span>${p.deaths}</span></div>`,
    )
    .join('')
}
function displayHud() {
  if (!local || !latest) return
  const p = local,
    s = latest,
    spec = WEAPONS[weapon],
    mode = MODES[s.mode],
    remaining = Math.max(0, Math.ceil(s.roundEnds - s.time))
  $('matchClock').textContent =
    Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0')
  $('matchName').textContent = `${MAPS[s.mapId].name} · ${mode.short}`
  $('matchScore').textContent = s.teamScores
    ? `${TEAM_NAMES[0]} ${s.teamScores[0]}–${s.teamScores[1]} ${TEAM_NAMES[1]}`
    : `${p.kills} / ${s.scoreLimit}`
  $('teamTag').hidden = !s.teamScores
  if (s.teamScores)
    $('teamTag').innerHTML = `<i class="team-dot team-${p.team}"></i>You · ${TEAM_NAMES[p.team as 0 | 1]}`
  $('weapons').hidden = !!mode.weapon
  if (mode.weapon) weapon = mode.weapon
  $('health').textContent = String(Math.round(p.health))
  $('healthBar').style.width = p.health + '%'
  $('healthBar').className = p.health <= 34 ? 'low' : ''
  $('weaponName').textContent = spec.name
  $('weaponKey').textContent = spec.key
  $('ammo').innerHTML =
    weapon === 'knife'
      ? '<span class="knife-glyph">⌁</span>'
      : `${Math.max(0, p.ammo)} <small>/ ${spec.mag}</small>`
  for (const slot of slots)
    slot.classList.toggle('active', slot.dataset.weapon === weapon)
  $('reloadProgress').className = p.reloadUntil ? 'active' : ''
  const total = spec.reload || 1
  ;($('reloadProgress').firstElementChild as HTMLElement).style.width =
    (1 - Math.max(0, p.reloadUntil - s.time) / total) * 100 + '%'
  world.reload = p.reloadUntil
    ? 1 - Math.max(0, p.reloadUntil - s.time) / total
    : 0
  $('respawn').textContent =
    'Back in ' + Math.max(1, Math.ceil(p.respawnAt - s.time))
  $('speed').textContent = Math.hypot(p.vx, p.vz).toFixed(1) + ' m/s'
  $('fps').textContent = fps + ' fps'
  $('hud').classList.toggle('critical', p.health > 0 && p.health < 32)
  if (s.restartAt) updateScore()
}
function interpolated(alpha: number): Player[] {
  if (!latest) return []
  return latest.players.map(p => {
    const b = previous?.players.find(q => q.id === p.id)
    if (!b || p.health <= 0 || b.health <= 0 || Math.hypot(b.x - p.x, b.z - p.z) > 4) return p
    const turn = ((p.yaw - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    return { ...p, x: b.x + (p.x - b.x) * alpha, y: b.y + (p.y - b.y) * alpha,
      z: b.z + (p.z - b.z) * alpha, yaw: b.yaw + turn * alpha }
  })
}
function currentInput(): Input {
  const alive = !!local && local.health > 0 && !latest?.restartAt
  return {
    ...idleInput(),
    yaw,
    pitch,
    weapon,
    forward: alive ? Number(keys.has('KeyW')) - Number(keys.has('KeyS')) : 0,
    side: alive ? Number(keys.has('KeyD')) - Number(keys.has('KeyA')) : 0,
    jump: alive && keys.has('Space'),
    fire: alive && fire,
    reload: alive && reload,
    aim: alive && aim,
  }
}
let last = performance.now()
function frame(now: number) {
  requestAnimationFrame(frame)
  const dt = Math.min((now - last) / 1000, 0.05)
  last = now
  frameCount++
  fpsTime += dt
  if (fpsTime >= 0.5) {
    fps = Math.round(frameCount / fpsTime)
    frameCount = 0
    fpsTime = 0
  }
  if (running() && session && local) {
    accumulator += dt
    hudClock += dt
    while (accumulator >= DT) {
      accumulator -= DT
      const input = currentInput()
      reload = false
      const snapshot = session.step(input)
      if (snapshot) receive(snapshot)
    }
    if (hudClock >= 0.1) { hudClock = 0; displayHud() }
    if (local.grounded && Math.hypot(local.vx, local.vz) > 2 && local.health > 0)
      sound.step(session.game.time, Math.hypot(local.vx, local.vz))
  }
  if (onlinePlaying && !onlinePaused && local && latest) {
    accumulator += dt
    hudClock += dt
    while (accumulator >= DT) {
      accumulator -= DT
      const input = currentInput()
      input.seq = ++onlineSeq
      reload = false
      onlineSocket?.input(input)
    }
    if (hudClock >= 0.1) { hudClock = 0; displayHud() }
    if (local.grounded && Math.hypot(local.vx, local.vz) > 2 && local.health > 0)
      sound.step(latest.time, Math.hypot(local.vx, local.vz))
  }
  $('lookHint').hidden = !(
    onlinePlaying &&
    !onlinePaused &&
    !document.pointerLockElement &&
    !freeLook &&
    !latest?.restartAt
  )
  const scopedNow =
    running() &&
    !!local &&
    weapon === 'sniper' &&
    aim &&
    local.health > 0 &&
    !latest?.restartAt
  if (scoped !== scopedNow) {
    scoped = scopedNow
    $('scope').hidden = !scoped
  }
  const players = running()
    ? onlinePlaying
      ? interpolated(
          Math.min(1, (performance.now() - lastSnapshotAt) / snapshotInterval),
        )
      : interpolated(accumulator / DT)
    : latest?.players ?? []
  world.updatePlayers(players, selfId)
  world.render(running() || !active() ? dt : 0, players.find(p => p.id === selfId), local ? { yaw, pitch, aim } : undefined, false)
  const showCrosshair = !scoped && !!local && local.health > 0 && !latest?.restartAt
  $('crosshair').className = (aim ? 'aim ' : '') + (showCrosshair ? '' : 'hidden')
  if (local)
    $('crosshair').style.setProperty(
      '--gap',
      5 + Math.hypot(local.vx, local.vz) * 0.35 + world.kick * (aim ? 40 : 90) + 'px',
    )
}
const inviteCode = cleanLobbyCode(
  new URLSearchParams(location.search).get('lobby'),
)
if (inviteCode && validLobbyCode(inviteCode)) {
  openOnline(inviteCode)
  if ($<HTMLInputElement>('nickname').value.trim()) startOnline(false)
}
requestAnimationFrame(frame)
// A touchscreen laptop still has a real mouse and keyboard, so this must never
// block play. A touch-only device just gets a short, non-blocking notice.
if (!matchMedia('(any-pointer: fine)').matches) {
  toast('Best played with a mouse and keyboard.')
}
