import {
  body,
  DT,
  EYE,
  fullMags,
  HEIGHT,
  idleInput,
  move,
  spray,
  WEAPONS,
  type Input,
  type Weapon,
} from './physics'
import { activeMap, direction, rayBox, spawns, wallDistance, waypoints } from './world'
import { route } from './navigation'
import { DEFAULT_MODE, MODES, type ModeDefinition, type ModeId } from './modes'
import type { Vec3 } from './world'
import type { GameEvent, Player, Snapshot, Stats } from './protocol'
type Actor = {
  p: Player
  input: Input
  queue: Input[]
  lastSeq: number
  nextShot: number
  lastFire: number
  target: number
  stuck: number
  path: Vec3[]
  nextRoute: number
  joined: number
  earned: Stats
  spin: number
  hold: number
  lastTarget: string
  focus: string
  focusUntil: number
  skill: number
}
type Rocket = {
  owner: string
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  life: number
}
const REGEN_DELAY = 5,
  REGEN_RATE = 16,
  RESPAWN_TIME = 1.8,
  ROCKET_SPEED = 32,
  BLAST_RADIUS = 4.6
export class Game {
  actors = new Map<string, Actor>()
  events: GameEvent[] = []
  rockets: Rocket[] = []
  time = 0
  mode: ModeDefinition
  roundEnds: number
  restartAt = 0
  roundId = crypto.randomUUID()
  onResult?: (id: string, stats: Stats) => void
  constructor(mode: ModeId = DEFAULT_MODE) {
    this.mode = MODES[mode]
    this.roundEnds = this.mode.roundSeconds
  }
  add(id: string, name: string, bot = false, team = -1) {
    if (this.actors.has(id)) return this.actors.get(id)!.p
    const a: Actor = {
      p: {
        ...body(),
        id,
        name,
        yaw: 0,
        pitch: 0,
        health: 100,
        kills: 0,
        deaths: 0,
        weapon: 'rifle',
        ammo: WEAPONS.rifle.mag,
        mags: fullMags(),
        lastHit: -REGEN_DELAY,
        reloadUntil: 0,
        respawnAt: 0,
        protectedUntil: 0,
        ack: 0,
        bot,
        team,
        shot: 0,
      },
      input: idleInput(),
      queue: [],
      lastSeq: 0,
      nextShot: 0,
      lastFire: 0,
      target: Math.floor(Math.random() * waypoints.length),
      stuck: 0,
      path: [],
      nextRoute: 0,
      joined: this.time,
      earned: { kills: 0, deaths: 0, wins: 0, matches: 0 },
      spin: 0,
      hold: this.time + 0.9,
      lastTarget: '',
      focus: '',
      focusUntil: 0,
      skill: 0.28 + Math.random() * 0.5,
    }
    this.actors.set(id, a)
    this.spawn(a)
    return a.p
  }
  remove(id: string) {
    const a = this.actors.get(id)
    if (a) this.save(a, false)
    this.actors.delete(id)
    this.rockets = this.rockets.filter((r) => r.owner !== id)
  }
  enqueue(id: string, inputs: Input[]) {
    const a = this.actors.get(id)
    if (!a) return
    for (const i of inputs) {
      if (i.seq <= a.lastSeq || i.seq > a.lastSeq + 512 || a.queue.length >= 12)
        continue
      a.lastSeq = i.seq
      a.queue.push(i)
    }
  }
  spawn(a: Actor) {
    const weapon = this.mode.weapon ?? 'rifle'
    const choices = spawns
      .map((s) => ({
        s,
        d: Math.min(
          1e3,
          ...[...this.actors.values()]
            .filter((o) => o !== a && o.p.health > 0)
            .map((o) => Math.hypot(o.p.x - s.x, o.p.z - s.z)),
        ),
      }))
      .sort((a, b) => b.d - a.d)
    const s = choices[Math.floor(Math.random() * Math.min(2, choices.length))].s
    Object.assign(a.p, body(s.x, s.y, s.z), {
      yaw: s.yaw,
      pitch: 0,
      health: 100,
      weapon: weapon as Weapon,
      ammo: WEAPONS[weapon].mag,
      mags: fullMags(),
      lastHit: this.time - REGEN_DELAY,
      reloadUntil: 0,
      respawnAt: 0,
      protectedUntil: this.time + 2.2,
      shot: 0,
    })
    a.path = []
    a.nextRoute = 0
    a.input = idleInput()
    a.input.yaw = s.yaw
    a.queue = []
    a.nextShot = this.time + 0.3
    a.spin = 0
    a.lastTarget = ''
    a.focus = ''
    a.focusUntil = 0
    a.hold = this.time + 0.6 + Math.random() * 0.5
  }
  save(a: Actor, completed: boolean) {
    if (a.p.bot) return
    const stats = {
      ...a.earned,
      matches: completed && this.time - a.joined > 10 ? 1 : 0,
    }
    if (Object.values(stats).some((n) => n > 0))
      this.onResult?.(a.p.id, stats)
    a.earned = { kills: 0, deaths: 0, wins: 0, matches: 0 }
  }
  tick() {
    this.time += DT
    if (this.restartAt) {
      if (this.time >= this.restartAt) {
        this.roundEnds = this.time + this.mode.roundSeconds
        this.restartAt = 0
        this.roundId = crypto.randomUUID()
        this.rockets.length = 0
        for (const a of this.actors.values()) {
          a.p.kills = a.p.deaths = 0
          a.joined = this.time
          this.spawn(a)
        }
      }
      return
    }
    const scores = this.teamScores()
    if (
      this.time >= this.roundEnds ||
      (this.mode.teams
        ? Math.max(...scores) >= this.mode.killLimit
        : [...this.actors.values()].some(
            (a) => a.p.kills >= this.mode.killLimit,
          ))
    ) {
      const ranked = [...this.actors.values()].sort(
        (a, b) => b.p.kills - a.p.kills || a.p.deaths - b.p.deaths,
      )
      let winners: Actor[] = []
      if (this.mode.teams) {
        const team = scores[0] === scores[1] ? -1 : scores[0] > scores[1] ? 0 : 1
        if (team >= 0)
          winners = [...this.actors.values()].filter((a) => a.p.team === team)
        this.events.push({
          type: 'round',
          winner: winners[0]?.p.id ?? null,
          team: team >= 0 ? team : undefined,
        })
      } else {
        const winner = ranked[0]?.p.kills ? ranked[0] : null
        if (winner) winners = [winner]
        this.events.push({ type: 'round', winner: winner?.p.id ?? null })
      }
      for (const winner of winners) winner.earned.wins++
      for (const a of this.actors.values()) this.save(a, true)
      this.restartAt = this.time + 9
      return
    }
    for (const a of this.actors.values()) {
      const p = a.p
      if (p.health <= 0) {
        a.queue = []
        if (this.time >= p.respawnAt) this.spawn(a)
        continue
      }
      if (p.bot) this.bot(a)
      else {
        const next = a.queue.shift()
        if (next) {
          a.input = next
          p.ack = next.seq
        } else {
          a.input = {
            ...a.input,
            forward: 0,
            side: 0,
            jump: false,
            fire: false,
            reload: false,
          }
        }
      }
      const i = a.input
      p.yaw = i.yaw
      p.pitch = i.pitch
      if (this.mode.weapon) {
        if (p.weapon !== this.mode.weapon) {
          p.weapon = this.mode.weapon
          p.reloadUntil = 0
          p.ammo = p.weapon === 'knife' ? 0 : p.mags[p.weapon]
          a.spin = 0
          a.nextShot = Math.max(a.nextShot, this.time + 0.12)
        }
      } else if (i.weapon !== p.weapon) {
        p.weapon = i.weapon
        p.reloadUntil = 0
        p.ammo = p.weapon === 'knife' ? 0 : p.mags[p.weapon]
        a.spin = 0
        a.nextShot = Math.max(a.nextShot, this.time + 0.12)
      }
      move(p, i)
      // Health regenerates after a quiet spell so one ambush is not fatal.
      if (
        p.health > 0 &&
        p.health < 100 &&
        this.time - p.lastHit > REGEN_DELAY
      )
        p.health = Math.min(100, p.health + REGEN_RATE * DT)
      if (p.reloadUntil && this.time >= p.reloadUntil) {
        if (p.weapon !== 'knife') {
          p.mags[p.weapon] = WEAPONS[p.weapon].mag
          p.ammo = p.mags[p.weapon]
        }
        p.reloadUntil = 0
      }
      if (
        p.weapon !== 'knife' &&
        i.reload &&
        !p.reloadUntil &&
        p.ammo < WEAPONS[p.weapon].mag
      )
        p.reloadUntil = this.time + WEAPONS[p.weapon].reload
      if (p.weapon === 'minigun')
        a.spin = Math.min(1, a.spin + (i.fire ? 4.5 : -2.2) * DT)
      else a.spin = 0
      if (this.time - a.lastFire > 0.25) p.shot = 0
      if (i.fire && this.time >= a.nextShot && !p.reloadUntil) {
        if (p.weapon !== 'knife' && p.ammo <= 0) {
          p.reloadUntil = this.time + WEAPONS[p.weapon].reload
          continue
        }
        this.fire(a)
      }
    }
    this.stepRockets()
  }
  damage(
    victim: Actor,
    amount: number,
    killer: Actor | undefined,
    head: boolean,
    weapon: Weapon,
  ) {
    const v = victim.p
    if (v.health <= 0 || v.protectedUntil > this.time) return false
    if (
      this.mode.teams &&
      killer &&
      killer !== victim &&
      killer.p.team === v.team
    )
      return false
    v.health = Math.max(0, v.health - Math.max(1, Math.round(amount)))
    v.lastHit = this.time
    if (v.health > 0) return false
    v.deaths++
    victim.earned.deaths++
    v.respawnAt = this.time + RESPAWN_TIME
    v.vx = v.vy = v.vz = 0
    if (killer && killer !== victim) {
      killer.p.kills++
      killer.earned.kills++
      this.events.push({ type: 'kill', killer: killer.p.id, victim: v.id, weapon, head })
    }
    return true
  }
  fire(a: Actor) {
    const p = a.p,
      spec = WEAPONS[p.weapon],
      knife = p.weapon === 'knife'
    const interval =
      p.weapon === 'minigun' ? spec.interval + (1 - a.spin) * 0.12 : spec.interval
    a.nextShot = this.time + interval
    a.lastFire = this.time
    p.protectedUntil = 0
    if (p.weapon !== 'knife') {
      const gun = p.weapon
      p.mags[gun]--
      p.ammo = p.mags[gun]
    }
    const recoil = spray(p.shot, a.input.aim, p.weapon),
      dir = direction(p.yaw + recoil.yaw, p.pitch + recoil.pitch)
    p.shot++
    const origin = { x: p.x, y: p.y + EYE, z: p.z }
    if (p.weapon === 'rocket') {
      const start = {
        x: origin.x + dir.x * 0.7,
        y: origin.y + dir.y * 0.7 - 0.1,
        z: origin.z + dir.z * 0.7,
      }
      this.rockets.push({
        owner: p.id,
        ...start,
        vx: dir.x * ROCKET_SPEED,
        vy: dir.y * ROCKET_SPEED,
        vz: dir.z * ROCKET_SPEED,
        life: 6,
      })
      this.events.push({ type: 'rocket', id: p.id, from: start, dir })
      return
    }
    let distance = Math.min(knife ? spec.range : spec.range, wallDistance(origin, dir)),
      victim: Actor | undefined,
      head = false
    for (const other of this.actors.values()) {
      const q = other.p
      if (
        q.id === p.id ||
        q.health <= 0 ||
        q.protectedUntil > this.time ||
        (this.mode.teams && q.team === p.team)
      )
        continue
      const position = q
      const d = rayBox(
        origin,
        dir,
        { x: position.x - 0.32, y: position.y, z: position.z - 0.32 },
        { x: position.x + 0.32, y: position.y + HEIGHT, z: position.z + 0.32 },
      )
      if (d < distance) {
        distance = d
        victim = other
        head = origin.y + dir.y * d > position.y + 1.3
      }
    }
    const to = {
      x: origin.x + dir.x * distance,
      y: origin.y + dir.y * distance,
      z: origin.z + dir.z * distance,
    }
    this.events.push({
      type: 'shot',
      id: p.id,
      from: origin,
      to,
      weapon: p.weapon,
      hit: victim?.p.id,
      head,
    })
    if (victim) {
      const falloff =
        p.weapon === 'rifle' || p.weapon === 'minigun'
          ? Math.max(0.6, 1 - Math.max(0, distance - 14) / 55)
          : 1
      this.damage(
        victim,
        this.mode.oneShot
          ? 500
          : head && spec.head > 0
            ? spec.head
            : spec.damage * falloff,
        a,
        head,
        p.weapon,
      )
    }
  }
  stepRockets() {
    for (let n = this.rockets.length - 1; n >= 0; n--) {
      const r = this.rockets[n],
        speed = Math.hypot(r.vx, r.vy, r.vz),
        steps = Math.max(1, Math.ceil((speed * DT) / 0.3)),
        dx = (r.vx * DT) / steps,
        dy = (r.vy * DT) / steps,
        dz = (r.vz * DT) / steps,
        length = Math.hypot(dx, dy, dz)
      let burst = false
      for (let s = 0; s < steps && !burst; s++) {
        if (length < 1e-6) {
          burst = true
          break
        }
        const dir = { x: dx / length, y: dy / length, z: dz / length },
          wall = wallDistance({ x: r.x, y: r.y, z: r.z }, dir)
        let hit: Actor | undefined,
          nearest = length
        for (const a of this.actors.values()) {
          const q = a.p
          if (
            q.id === r.owner ||
            q.health <= 0 ||
            (this.mode.teams && q.team === this.actors.get(r.owner)?.p.team)
          )
            continue
          const d = rayBox(
            { x: r.x, y: r.y, z: r.z },
            dir,
            { x: q.x - 0.34, y: q.y, z: q.z - 0.34 },
            { x: q.x + 0.34, y: q.y + HEIGHT, z: q.z + 0.34 },
          )
          if (d < nearest) {
            nearest = d
            hit = a
          }
        }
        if (wall < nearest) {
          r.x += dir.x * wall
          r.y += dir.y * wall
          r.z += dir.z * wall
          burst = true
        } else if (hit) {
          r.x += dir.x * nearest
          r.y += dir.y * nearest
          r.z += dir.z * nearest
          burst = true
        } else {
          r.x += dx
          r.y += dy
          r.z += dz
        }
      }
      r.life -= DT
      if (burst || r.life <= 0) {
        this.rockets.splice(n, 1)
        this.explode({ x: r.x, y: r.y, z: r.z }, r.owner)
      }
    }
  }
  explode(at: Vec3, owner: string) {
    this.events.push({ type: 'explosion', at, radius: BLAST_RADIUS })
    const killer = this.actors.get(owner)
    for (const victim of this.actors.values()) {
      const q = victim.p
      if (q.health <= 0) continue
      const dx = q.x - at.x,
        dy = q.y + HEIGHT * 0.5 - at.y,
        dz = q.z - at.z,
        d = Math.hypot(dx, dy, dz)
      if (d > BLAST_RADIUS) continue
      const falloff = Math.max(0.25, 1 - d / BLAST_RADIUS)
      // Rocket jump: the owner gets the push, never the pain.
      if (q.id !== owner) {
        const dir =
          d > 0.001
            ? { x: dx / d, y: dy / d, z: dz / d }
            : { x: 0, y: 1, z: 0 }
        const from = {
          x: at.x + dir.x * 0.16,
          y: at.y + dir.y * 0.16,
          z: at.z + dir.z * 0.16,
        }
        if (d < 1.1 || wallDistance(from, dir) > d - 0.4)
          this.damage(victim, 108 * falloff, killer, false, 'rocket')
      }
      const push = falloff * 9
      q.vx += (dx / Math.max(d, 0.2)) * push
      q.vz += (dz / Math.max(d, 0.2)) * push
      q.vy += 1.5 + falloff * 3.2
    }
  }
  bot(a: Actor) {
    const p = a.p,
      i = idleInput()
    i.seq = ++a.lastSeq
    i.yaw = p.yaw
    i.pitch = p.pitch
    i.weapon = this.mode.weapon ?? p.weapon
    const targets = [...this.actors.values()]
      .filter(
        (b) =>
          b !== a &&
          b.p.health > 0 &&
          (!this.mode.teams || b.p.team !== p.team),
      )
      .map((b) => ({ b, d: Math.hypot(p.x - b.p.x, p.z - b.p.z) }))
      .sort((a, b) => a.d - b.d)
    const visible = targets.filter((target) => {
      const d = direction(Math.atan2(-(target.b.p.x - p.x), -(target.b.p.z - p.z)), 0)
      return wallDistance({ x: p.x, y: p.y + 1.3, z: p.z }, d) > target.d - 0.45
    })
    // Latch onto a target for a few seconds so aiming has consequences.
    const seen =
      visible.find((v) => v.b.p.id === a.focus && this.time < a.focusUntil) ??
      visible[0]
    if (seen && seen.d < 26) {
      const q = seen.b.p
      if (a.focus !== q.id) {
        a.focus = q.id
        a.focusUntil = this.time + 2.4 + a.skill * 1.8
        a.lastTarget = q.id
        // Fresh targets get a human moment to react before the first burst.
        a.hold = this.time + 0.4 + a.skill * 0.35
      }
      const aim = Math.atan2(-(q.x - p.x), -(q.z - p.z))
      const turn = ((aim - i.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI
      i.yaw += Math.max(-0.085, Math.min(0.085, turn))
      const jitter = 0.09 - a.skill * 0.035
      i.yaw += Math.sin(this.time * 1.7 + a.skill * 13) * jitter
      // Aim at centre mass from eye height, never above the head.
      i.pitch =
        Math.atan2(q.y + 0.95 - (p.y + EYE), seen.d) +
        Math.cos(this.time * 2.6 + a.skill * 7) * jitter * 0.5
      if (!this.mode.weapon)
        i.weapon =
          p.weapon === 'minigun'
            ? seen.d > 12
              ? 'rifle'
              : 'minigun'
            : seen.d < 8
              ? 'minigun'
              : p.weapon
      i.fire =
        Math.sin(this.time * (3.1 + a.skill * 0.6) + a.skill * 20) > 0.25 &&
        this.time > a.hold &&
        this.time - a.joined > 1.4 &&
        Math.abs(turn) < 0.25 &&
        q.protectedUntil <= this.time
      i.forward = seen.d > 11 ? 1 : 0
      i.side =
        Math.sin(this.time * 0.55 + a.skill * 17) > 0.35
          ? 1
          : Math.sin(this.time * 0.55 + a.skill * 17) < -0.35
            ? -1
            : 0
      i.jump = Math.sin(this.time * 0.8 + a.skill * 9) > 0.97
    } else {
      a.lastTarget = ''
      a.focus = ''
      if (this.time >= a.nextRoute || !a.path.length || a.stuck > 1) {
        const destination = targets[0]?.b.p ?? waypoints[a.target]
        a.path = route(p, destination)
        a.nextRoute = this.time + 1.5
        a.stuck = 0
      }
      while (
        a.path.length &&
        Math.hypot(a.path[0].x - p.x, a.path[0].z - p.z) < 0.45
      )
        a.path.shift()
      const target = a.path[0]
      if (target) {
        i.yaw = Math.atan2(-(target.x - p.x), -(target.z - p.z))
        i.forward = 1
      }
      i.pitch = 0
      i.jump = Math.sin(this.time * 0.7 + a.skill * 5) > 0.94
    }
    if (Math.hypot(p.vx, p.vz) < 0.5) a.stuck += DT
    else a.stuck = 0
    if (p.ammo === 0) i.reload = true
    a.input = i
  }
  teamScores(): [number, number] {
    const scores: [number, number] = [0, 0]
    for (const a of this.actors.values())
      if (a.p.team === 0 || a.p.team === 1) scores[a.p.team] += a.p.kills
    return scores
  }
  snapshot(): Snapshot {
    return {
      type: 'snapshot',
      time: this.time,
      roundEnds: this.roundEnds,
      restartAt: this.restartAt,
      roundId: this.roundId,
      mode: this.mode.id,
      mapId: activeMap.id,
      scoreLimit: this.mode.killLimit,
      teamScores: this.mode.teams ? this.teamScores() : null,
      players: [...this.actors.values()].map((a) => ({
        ...a.p,
        mags: { ...a.p.mags },
      })),
      events: this.events.splice(0),
    }
  }
}
