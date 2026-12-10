import { expect, test } from 'bun:test'
import { SoloSession, readStats } from '../src/shared/session'
import { body, idleInput, move } from '../src/shared/physics'
import { route } from '../src/shared/navigation'
import { DEFAULT_MAP, MAPS, MAP_IDS, setActiveMap } from '../src/shared/world'
const memory = () => {
  const values = new Map<string, string>()
  return { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => { values.set(k, v) } }
}
test('pause freezes physics, bots, reloads and the round clock', () => {
  const s = new SoloSession('Player', memory())
  const before = s.game.snapshot()
  for (let i = 0; i < 600; i++) s.step({ ...idleInput(), fire: true, forward: 1 })
  expect(s.game.snapshot()).toEqual(before)
  s.paused = false
  s.step(idleInput())
  expect(s.game.time).toBeGreaterThan(0)
  s.paused = true
  const paused = s.game.snapshot()
  for (let i = 0; i < 600; i++) s.step(idleInput())
  expect(s.game.snapshot()).toEqual(paused)
})
test('completed rounds save once and survive a new session', () => {
  const store = memory(), s = new SoloSession('Player', store)
  const player = s.game.actors.get('you')!
  player.p.kills = 25
  player.earned.kills = 25
  player.joined = -20
  s.paused = false
  s.step(idleInput())
  for (let i = 0; i < 30; i++) s.step(idleInput())
  s.finish()
  new SoloSession('Player', store)
  expect(readStats(store)).toEqual({ kills: 25, deaths: 0, wins: 1, matches: 1 })
})
test('opponents can navigate between every spawn on every map', () => {
  for (const id of MAP_IDS) {
    setActiveMap(id)
    const spawns = MAPS[id].spawns
    for (let i = 0; i < spawns.length; i++)
      for (let j = 0; j < spawns.length; j++)
        if (i !== j)
          expect(route(spawns[i], spawns[j]).length).toBeGreaterThan(0)
  }
  setActiveMap(DEFAULT_MAP)
})
test('all ten arenas load and their signature climbs are reachable', () => {
  expect(MAP_IDS).toEqual([
    'quarry', 'foundry', 'ridge', 'shiro', 'cinder', 'skyhold',
    'neon', 'lagoon', 'canyon', 'grove',
  ])
  for (const id of MAP_IDS) {
    setActiveMap(id)
    expect(MAPS[id].solids.length).toBeGreaterThan(20)
    expect(MAPS[id].spawns.length).toBeGreaterThan(0)
  }
  const climb = (x: number, z: number, yaw: number, frames: number) => {
    const b = body(x, 0, z)
    let top = 0
    for (let n = 0; n < frames; n++) {
      move(b, { ...idleInput(), yaw, forward: 1, jump: true })
      top = Math.max(top, b.y)
    }
    return top
  }
  setActiveMap('grove')
  expect(climb(-16, 22, 0, 900)).toBeGreaterThan(5.3)
  setActiveMap('lagoon')
  expect(climb(10, -18.9, -Math.PI / 2, 300)).toBeGreaterThan(1.5)
  setActiveMap(DEFAULT_MAP)
})

test('team and one shot sessions apply their own rules', () => {
  const team = new SoloSession('Player', memory(), {
    modeId: 'tdm',
    mapId: 'foundry',
  })
  expect(team.game.mode.teams).toBe(true)
  expect(team.game.actors.size).toBe(6)
  expect(new Set([...team.game.actors.values()].map((a) => a.p.team))).toEqual(
    new Set([0, 1]),
  )
  const insta = new SoloSession('Player', memory(), {
    modeId: 'instagib',
    mapId: 'ridge',
  })
  expect(insta.game.mode.oneShot).toBe(true)
  expect(insta.game.actors.get('you')!.p.weapon).toBe('sniper')
  setActiveMap(DEFAULT_MAP)
})
test('bots play a full local round and restart with clean scores', () => {
  const s = new SoloSession('Player', memory())
  s.paused = false
  let ended = false, restarted = false, botKills = 0
  const firstRound = s.game.roundId
  for (let i = 0; i < 16000; i++) {
    const snapshot = s.step(idleInput())!
    botKills = Math.max(botKills, ...snapshot.players.filter(p => p.bot).map(p => p.kills))
    if (snapshot.restartAt) ended = true
    if (snapshot.roundId !== firstRound) { restarted = true; expect(snapshot.players.every(p => p.kills === 0)).toBe(true); break }
  }
  expect(botKills).toBeGreaterThan(0)
  expect(ended).toBe(true)
  expect(restarted).toBe(true)
})
