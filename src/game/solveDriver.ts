import type { Click } from '../playtest/player'
import type { Mission } from '../shared/mission/compile'
import { TICK_SECONDS } from '../shared/world/rules'
import { EMPTY_TREE } from '../shared/world/saveTree'
import { World } from '../shared/world/world'
import { type Bodies, bodiesOf, type Driver } from './driver'

// Gives the recorded orders of a won game, at the moments they were given.
export class SolveDriver implements Driver {
  readonly world: World
  before: Bodies
  readonly shared = false
  readonly replayed = true
  readonly saves = EMPTY_TREE
  private tick = 0
  private given = 0
  private owed = 0

  constructor(
    mission: Mission,
    private readonly clicks: Click[],
  ) {
    this.world = new World(mission)
    this.before = bodiesOf(this.world)
  }

  owns(): boolean {
    return true
  }

  request(): boolean {
    return false
  }

  advance(seconds: number): number {
    this.owed += seconds
    while (this.owed >= TICK_SECONDS) {
      this.giveDue()
      this.before = bodiesOf(this.world)
      this.world.step(TICK_SECONDS)
      this.tick++
      this.owed -= TICK_SECONDS
    }
    return this.owed / TICK_SECONDS
  }

  private giveDue(): void {
    for (; this.clicks[this.given]?.tick === this.tick; this.given++) {
      const { who, command } = this.clicks[this.given]!
      this.world.order(who, command)
    }
  }
}
