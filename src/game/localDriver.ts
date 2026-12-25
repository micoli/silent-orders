import type { Mission } from '../shared/mission/compile'
import { TICK_SECONDS } from '../shared/world/rules'
import { World, type WorldState } from '../shared/world/world'
import { type Bodies, bodiesOf, type Driver, type Request } from './driver'
import { keepSave, readSave } from './saves'

// A player alone with the whole team, on this machine.
export class LocalDriver implements Driver {
  world: World
  before: Bodies
  readonly shared = false
  private owed = 0

  constructor(
    private readonly mission: Mission,
    saved: WorldState | null = null,
  ) {
    this.world = saved ? World.restore(mission, saved) : new World(mission)
    this.before = bodiesOf(this.world)
  }

  get canLoad(): boolean {
    return readSave(this.mission.id, 'quick') !== null
  }

  owns(): boolean {
    return true
  }

  advance(seconds: number): number {
    this.owed += seconds
    while (this.owed >= TICK_SECONDS) {
      this.before = bodiesOf(this.world)
      this.world.step(TICK_SECONDS)
      this.owed -= TICK_SECONDS
    }
    return this.owed / TICK_SECONDS
  }

  request(request: Request): boolean {
    const { world } = this
    switch (request.do) {
      case 'order':
        return world.order(request.kind, request.command)
      case 'prepare':
        return world.prepare(request.kind, request.command)
      case 'launch':
        world.launch()
        return true
      case 'save':
        if (world.outcome !== 'playing') return false
        world.saves++
        return keepSave(this.mission.id, 'quick', world.save())
      case 'load':
        return this.load()
    }
  }

  private load(): boolean {
    const saved = readSave(this.mission.id, 'quick')
    if (!saved) return false
    const { saves } = this.world
    this.world = World.restore(this.mission, saved)
    this.world.saves = Math.max(saves, saved.saves)
    this.before = bodiesOf(this.world)
    return true
  }
}
