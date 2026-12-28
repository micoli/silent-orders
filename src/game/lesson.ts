import type { Mission } from '../shared/mission/compile'
import type { SpecialistKind } from '../shared/mission/schema'
import type { Command } from '../shared/world/commands'
import { TICK_SECONDS } from '../shared/world/rules'
import { EMPTY_TREE } from '../shared/world/saveTree'
import { World } from '../shared/world/world'
import { type Bodies, bodiesOf, type Driver } from './driver'
import practiceQuarry from './lessons/practice-quarry.json'
import trainingYard from './lessons/training-yard.json'

export interface LessonStep {
  // How many steps of the world after the start.
  tick: number
  who: SpecialistKind
  command: Command
  text: { fr: string; en: string }
}

// Won games to be watched, with why each order is given.
export const LESSONS: Partial<Record<string, LessonStep[]>> = {
  'training-yard': trainingYard as LessonStep[],
  'practice-quarry': practiceQuarry as LessonStep[],
}

const PACE = { normal: 1, waiting: 3, skipping: 10 }
// Someone just sent is watched at a normal pace for a while, and so is what comes before an order.
const WATCHED_TICKS = 50
const readingSeconds = ({ text }: LessonStep) => 1.5 + text.fr.length * 0.05

// Gives the orders of a lesson, and holds time before each for as long as it takes to read why.
export class LessonDriver implements Driver {
  readonly world: World
  before: Bodies
  readonly shared = false
  readonly saves = EMPTY_TREE
  private tick = 0
  private given = 0
  private owed = 0
  // Seconds left to read about the next order, null while time goes by.
  private left: number | null = null
  private skipping = false

  constructor(
    mission: Mission,
    readonly steps: LessonStep[],
  ) {
    this.world = new World(mission)
    this.before = bodiesOf(this.world)
  }

  get reading(): boolean {
    return this.left !== null
  }

  // Of the order being explained, or else of the last one given. -1 before the first.
  get index(): number {
    return this.reading ? this.given : this.given - 1
  }

  get hurried(): boolean {
    return !this.reading && this.pace > 1
  }

  owns(): boolean {
    return true
  }

  request(): boolean {
    return false
  }

  // Goes straight to the next order.
  skip(): void {
    if (this.reading) this.give()
    else this.skipping = true
  }

  advance(seconds: number): number {
    if (this.left !== null) {
      this.left -= seconds
      if (this.left <= 0) this.give()
      return 0
    }
    this.owed += seconds * this.pace
    while (this.owed >= TICK_SECONDS) {
      const next = this.steps[this.given]
      if (next?.tick === this.tick) {
        this.explain(next)
        return 0
      }
      this.before = bodiesOf(this.world)
      this.world.step(TICK_SECONDS)
      this.tick++
      this.owed -= TICK_SECONDS
    }
    return this.owed / TICK_SECONDS
  }

  private get pace(): number {
    if (this.skipping) return PACE.skipping
    const next = this.steps[this.given]
    const last = this.steps[this.given - 1]
    if (!next || !last) return PACE.normal
    return this.tick - last.tick > WATCHED_TICKS && next.tick - this.tick > WATCHED_TICKS ? PACE.waiting : PACE.normal
  }

  private explain(step: LessonStep): void {
    this.before = bodiesOf(this.world)
    this.left = readingSeconds(step)
    this.owed = 0
    this.skipping = false
  }

  private give(): void {
    const { who, command } = this.steps[this.given]!
    this.world.order(who, command)
    this.given++
    this.left = null
  }
}
