import type { Mission } from '../shared/mission/compile'
import type { PlanItem } from '../shared/world/plan'
import { changePlan } from '../shared/world/planChange'
import { TICK_SECONDS } from '../shared/world/rules'
import {
  addAutomatic,
  addNamed,
  hasProgress,
  isAutomaticDue,
  loadSave,
  outlineOf,
  removeSave,
  renameSave,
  type SaveOutline,
  type SaveTree,
  stateToResume,
} from '../shared/world/saveTree'
import { World } from '../shared/world/world'
import { type Bodies, bodiesOf, type Driver, type Request } from './driver'
import { keepTree, readTree } from './saves'

// A player alone with the whole team, on this machine.
export class LocalDriver implements Driver {
  readonly world: World
  before: Bodies
  readonly shared = false
  private owed = 0
  private tree: SaveTree

  constructor(
    mission: Mission,
    // What its saves are kept under.
    private readonly game = mission.id,
    // Taken over from the attempt before, when starting anew.
    plan: PlanItem[] = [],
  ) {
    this.tree = readTree(game)
    const saved = stateToResume(this.tree)
    this.world = saved ? World.restore(mission, saved) : new World(mission)
    if (!saved) this.world.takeUp(plan)
    this.before = bodiesOf(this.world)
  }

  get saves(): SaveOutline {
    return outlineOf(this.tree)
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
      if (isAutomaticDue(this.tree, this.world)) this.keep(addAutomatic(this.tree, this.world, Date.now()))
    }
    return this.owed / TICK_SECONDS
  }

  request(request: Request): boolean {
    const { world } = this
    switch (request.do) {
      case 'order':
        return world.order(request.kind, request.command)
      case 'save':
        return this.save()
      case 'load':
        return this.load(request.save)
      case 'rename':
        return this.keep(renameSave(this.tree, request.save, request.name))
      case 'remove':
        return this.keep(removeSave(this.tree, request.save))
      default:
        return changePlan(
          world,
          request,
          world.specialists.map(({ kind }) => kind),
        )
    }
  }

  // A won mission is not gone on with.
  leave(): void {
    if (this.world.outcome === 'won') this.abandon()
    else if (hasProgress(this.tree, this.world)) this.keep(addAutomatic(this.tree, this.world, Date.now()))
  }

  abandon(): void {
    this.keep({ ...this.tree, current: null })
  }

  private save(): boolean {
    const { world, tree } = this
    if (world.outcome !== 'playing') return false
    world.saves++
    const added = addNamed(tree, world, Date.now())
    if (added && this.keep(added)) return true
    world.saves--
    this.tree = tree
    return false
  }

  private load(id: number): boolean {
    const loaded = loadSave(this.tree, this.world, id, Date.now())
    if (!loaded) return false
    this.before = bodiesOf(this.world)
    this.owed = 0
    this.keep(loaded)
    return true
  }

  // Goes on with the tree even when this device cannot store it.
  private keep(tree: SaveTree): boolean {
    this.tree = tree
    return keepTree(this.game, tree)
  }
}
