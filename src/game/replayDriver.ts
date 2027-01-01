import type { Mission } from '../shared/mission/compile'
import type { SpecialistKind } from '../shared/mission/schema'
import { applyDeed, type Entry } from '../shared/world/journal'
import { TICK_SECONDS } from '../shared/world/rules'
import { EMPTY_TREE } from '../shared/world/saveTree'
import { World } from '../shared/world/world'
import { type Bodies, bodiesOf, type Driver } from './driver'

// Does again what was done in a recorded game, at the same moments.
export class ReplayDriver implements Driver {
  readonly world: World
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

  advance(seconds: number): number {
    this.owed += seconds
    while (this.owed >= TICK_SECONDS && !this.over) {
      this.giveDue()
      this.before = bodiesOf(this.world)
      this.world.step(TICK_SECONDS)
      this.tick++
      this.owed -= TICK_SECONDS
    }
    if (this.over) this.owed = 0
    return this.over ? 1 : this.owed / TICK_SECONDS
  }

  private giveDue(): void {
    for (let entry = this.entries[this.given]; entry && entry.tick <= this.tick; entry = this.entries[++this.given]) {
      applyDeed(this.world, entry.deed)
      if (entry.deed.do === 'order') this.ordered.set(entry.deed.kind, this.world.time)
    }
  }
}
