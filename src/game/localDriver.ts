import type { Mission } from '../shared/mission/compile'
import { missionById } from '../shared/mission/missions'
import type { SpecialistKind } from '../shared/mission/schema'
import { applyDeed, type Deed, type Entry, rounded, tickOf } from '../shared/world/journal'
import type { PlanItem } from '../shared/world/plan'
import { TICK_SECONDS } from '../shared/world/rules'
import {
  addAutomatic,
  addNamed,
  EMPTY_TREE,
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
import type { Progress } from './progressFile'
import { keepReplay, type Replay } from './replay'
import { keepTree, readTree, treeEntry } from './saves'

// A player alone with the whole team, on this machine.
export class LocalDriver implements Driver {
  readonly world: World
  before: Bodies
  readonly shared = false
  private owed = 0
  private tree: SaveTree
  // Null when the game goes on from a save which does not tell how it got there.
  private journal: Entry[] | null
  record: Replay | null = null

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
    this.journal = saved ? this.journalOf(this.tree) : []
    if (!saved && plan.length) this.do({ do: 'takeUp', items: plan })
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
      const wasPlaying = this.world.outcome === 'playing'
      this.world.step(TICK_SECONDS)
      if (wasPlaying && this.world.outcome === 'won') this.keepRecord()
      this.owed -= TICK_SECONDS
      if (isAutomaticDue(this.tree, this.world)) this.keep(addAutomatic(this.tree, this.world, Date.now(), null, this.journal))
    }
    return this.owed / TICK_SECONDS
  }

  request(request: Request): boolean {
    switch (request.do) {
      case 'save':
        return this.save()
      case 'load':
        return this.load(request.save)
      case 'rename':
        return this.keep(renameSave(this.tree, request.save, request.name))
      case 'remove':
        return this.keep(removeSave(this.tree, request.save))
      default:
        return this.do(request)
    }
  }

  // A won mission is not gone on with.
  leave(): void {
    if (this.world.outcome === 'won') this.abandon()
    else if (hasProgress(this.tree, this.world)) this.keep(addAutomatic(this.tree, this.world, Date.now(), null, this.journal))
  }

  abandon(): void {
    this.keep({ ...this.tree, current: null })
  }

  exportGame(): Progress {
    return treeEntry(this.game, addNamed(EMPTY_TREE, this.world, Date.now(), this.journal)!)
  }

  private save(): boolean {
    const { world, tree } = this
    if (world.outcome !== 'playing') return false
    world.saves++
    const added = addNamed(tree, world, Date.now(), this.journal)
    if (added && this.keep(added)) return true
    world.saves--
    this.tree = tree
    return false
  }

  private load(id: number): boolean {
    const loaded = loadSave(this.tree, this.world, id, Date.now(), this.journal)
    if (!loaded) return false
    this.before = bodiesOf(this.world)
    this.owed = 0
    this.record = null
    this.journal = this.journalOf(loaded)
    this.keep(loaded)
    return true
  }

  private do(asked: Deed): boolean {
    const deed = rounded(asked)
    const tick = tickOf(this.world)
    const done = applyDeed(this.world, deed)
    // A refused order may still have changed something.
    if (done || deed.do === 'order') this.journal?.push({ tick, deed })
    return done
  }

  private journalOf({ saves, current }: SaveTree): Entry[] | null {
    const journal = saves.find(({ id }) => id === current)?.journal
    return journal ? [...journal] : null
  }

  private keepRecord(): void {
    const [mission = '', extra = null] = this.game.split('+') as [string, SpecialistKind?]
    if (!this.journal || !missionById(mission)) return
    this.record = { version: 1, mission, extra, ticks: tickOf(this.world), entries: [...this.journal] }
    keepReplay(this.game, this.record)
  }

  // Goes on with the tree even when this device cannot store it.
  private keep(tree: SaveTree): boolean {
    this.tree = tree
    return keepTree(this.game, tree)
  }
}
