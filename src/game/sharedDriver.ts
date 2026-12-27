import type { GameSession, GameState } from '../net/gameSession'
import type { Snapshot } from '../net/protocol'
import type { Mission } from '../shared/mission/compile'
import type { SpecialistKind } from '../shared/mission/schema'
import { changePlan } from '../shared/world/planChange'
import type { SaveOutline } from '../shared/world/saveTree'
import { World } from '../shared/world/world'
import { type Bodies, bodiesOf, type Driver, type Request } from './driver'

const USUAL_GAP = 0.05
const LONGEST_GAP = 0.3

// A mission run by the host and shown here: the world only follows what the host sends.
export class SharedDriver implements Driver {
  readonly world: World
  readonly shared = true
  before: Bodies
  snapshot: Snapshot
  private elapsed = 0
  private gap = USUAL_GAP

  constructor(
    mission: Mission,
    private readonly session: Pick<GameSession, 'subscribe' | 'act'>,
    first: Snapshot,
  ) {
    this.snapshot = first
    this.world = World.restore(mission, first.world!)
    this.before = bodiesOf(this.world)
  }

  get saves(): SaveOutline {
    return this.snapshot.saves
  }

  owns(kind: SpecialistKind): boolean {
    return this.snapshot.owners[kind] === this.snapshot.selfId
  }

  advance(seconds: number): number {
    this.elapsed += seconds
    return Math.min(1, this.elapsed / this.gap)
  }

  // Tried at once on this machine's copy, which tells whether it is possible and shows it before the host answers.
  request(request: Request): boolean {
    if ('kind' in request && !this.owns(request.kind)) return false
    if (!this.attempt(request)) return false
    this.session.act(request)
    return true
  }

  private attempt(request: Request): boolean {
    switch (request.do) {
      case 'order':
        return this.world.order(request.kind, request.command)
      case 'save':
      case 'load':
      case 'rename':
      case 'remove':
        return true
      default:
        return changePlan(
          this.world,
          request,
          this.world.specialists.map(({ kind }) => kind).filter((kind) => this.owns(kind)),
        )
    }
  }

  // Follows the host until the returned function is called.
  connect(): () => void {
    return this.session.subscribe((state) => this.follow(state))
  }

  private follow({ snapshot }: GameState): void {
    if (!snapshot) return
    const sameRound = snapshot.round === this.snapshot.round
    this.snapshot = snapshot
    if (!snapshot.world || !sameRound || snapshot.world.time === this.world.time) return
    this.before = bodiesOf(this.world)
    // Follows how often the host really sends, which a slow link lowers.
    this.gap += (Math.min(LONGEST_GAP, Math.max(USUAL_GAP, this.elapsed)) - this.gap) * 0.2
    this.elapsed = 0
    this.world.adopt(structuredClone(snapshot.world))
  }
}
