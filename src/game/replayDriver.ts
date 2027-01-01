import type { Mission } from '../shared/mission/compile'
import type { SpecialistKind } from '../shared/mission/schema'
import { applyDeed, type Entry } from '../shared/world/journal'
import { TICK_SECONDS } from '../shared/world/rules'
import { EMPTY_TREE } from '../shared/world/saveTree'
import { World } from '../shared/world/world'
import { type Bodies, bodiesOf, type Driver } from './driver'

// Does again what was done in a recorded game, at the same moments.
export class ReplayDriver implements Driver {
  world: World
  before: Bodies
  readonly shared = false
  readonly replayed = true
  readonly saves = EMPTY_TREE
  readonly ordered = new Map<SpecialistKind, number>()
  private tick = 0
  private given = 0
  private owed = 0

  constructor(
    mission: Mission,
    private readonly entries: Entry[],
    // When the recorded game was won, null when not told.
    private readonly ends: number | null = null,
  ) {
    this.world = new World(mission)
    this.before = bodiesOf(this.world)
  }

  // `stale` when the game no longer goes as it was recorded.
  get over(): 'won' | 'stale' | null {
    const { outcome } = this.world
    if (this.ends === null) return null
    if (outcome === 'playing' && this.tick < this.ends) return null
    return outcome === 'won' && this.tick === this.ends ? 'won' : 'stale'
  }

  owns(): boolean {
    return true
  }

  request(): boolean {
    return false
  }

  // How much of the recorded game has been watched, from 0 to 1.
  get progress(): number {
    return this.ends ? this.tick / this.ends : 0
  }

  // The world only goes forward: going back starts it over.
  seek(progress: number): void {
    const goal = Math.round(progress * (this.ends ?? 0))
    if (goal < this.tick) {
      this.world = new World(this.world.mission)
      this.tick = 0
      this.given = 0
      this.ordered.clear()
    }
    while (this.tick < goal && !this.over) this.step()
    this.before = bodiesOf(this.world)
    this.owed = 0
  }

  advance(seconds: number): number {
    this.owed += seconds
    while (this.owed >= TICK_SECONDS && !this.over) {
      this.giveDue()
      this.before = bodiesOf(this.world)
      this.step()
      this.owed -= TICK_SECONDS
    }
    if (this.over) this.owed = 0
    return this.over ? 1 : this.owed / TICK_SECONDS
  }

  private step(): void {
    this.giveDue()
    this.world.step(TICK_SECONDS)
    this.tick++
  }

  private giveDue(): void {
    for (let entry = this.entries[this.given]; entry && entry.tick <= this.tick; entry = this.entries[++this.given]) {
      applyDeed(this.world, entry.deed)
      if (entry.deed.do === 'order') this.ordered.set(entry.deed.kind, this.world.time)
    }
  }
}
