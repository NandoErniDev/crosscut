import { Game } from './game'
import { DEFAULT_MAP, type MapId } from './maps'
import { DEFAULT_MODE, MODES, type ModeId } from './modes'
import type { Input } from './physics'
import { emptyStats, type Stats } from './protocol'
import { setActiveMap } from './world'
export type SessionOptions = { mapId?: MapId; modeId?: ModeId }
export type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void }
const statsKey = 'crosscut-solo-stats-v1'
export function readStats(storage: Storage): Stats {
  try {
    const value = JSON.parse(storage.getItem(statsKey) ?? '{}')
    const stats = emptyStats()
    for (const key of Object.keys(stats) as (keyof Stats)[])
      if (Number.isSafeInteger(value[key]) && value[key] >= 0) stats[key] = value[key]
    return stats
  } catch { return emptyStats() }
}
export class SoloSession {
  game: Game
  paused = true
  private sequence = 0
  constructor(name: string, storage: Storage, options: SessionOptions = {}) {
    setActiveMap(options.mapId ?? DEFAULT_MAP)
    const mode = MODES[options.modeId ?? DEFAULT_MODE]
    this.game = new Game(mode.id)
    this.game.add('you', name, false, mode.teams ? 0 : -1)
    for (const [index, bot] of ['Flint', 'Mica', 'Slate', 'Onyx', 'Jasper'].entries())
      this.game.add(
        bot.toLowerCase(),
        bot,
        true,
        mode.teams ? (index < 2 ? 0 : 1) : -1,
      )
    this.game.onResult = (_id, earned) => {
      const stats = readStats(storage)
      for (const key of Object.keys(stats) as (keyof Stats)[]) stats[key] += earned[key]
      storage.setItem(statsKey, JSON.stringify(stats))
    }
  }
  step(input: Input) {
    if (this.paused) return
    this.game.enqueue('you', [{ ...input, seq: ++this.sequence }])
    this.game.tick()
    return this.game.snapshot()
  }
  save() {
    const player = this.game.actors.get('you')
    if (player) this.game.save(player, false)
  }
  finish() {
    this.paused = true
    this.game.remove('you')
  }
}
