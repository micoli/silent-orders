import type { HostGame, HostGameFactory } from '@micoli/p2p-game'
import { countStarted, countWon } from '../monitoring/missionMetrics'
import { compile } from '../shared/mission/compile'
import { extrasFor, withExtra } from '../shared/mission/extra'
import { MISSIONS, missionById } from '../shared/mission/missions'
import type { MissionJson, SpecialistKind } from '../shared/mission/schema'
import { changePlan } from '../shared/world/planChange'
import { TICK_SECONDS } from '../shared/world/rules'
import {
  addAutomatic,
  addNamed,
  EMPTY_TREE,
  isAutomaticDue,
  loadSave,
  outlineOf,
  removeSave,
  renameSave,
  type SaveTree,
} from '../shared/world/saveTree'
import { World } from '../shared/world/world'
import { lighten } from './lighten'
import {
  type Action,
  type Arrival,
  actionSchema,
  type GameProtocol,
  type GameSave,
  type Owners,
  type Player,
  type Proposal,
  type Snapshot,
} from './protocol'

const MAX_PLAYERS = 6
const NAME_LENGTH = 20
// How old the copy the next host starts from may get, in seconds of play.
const REPLICATED_EVERY = 2

const cleanName = (name: unknown) => String(name).trim().slice(0, NAME_LENGTH) || '?'

// One game shared by several players: the lobby, who plays whom, and the mission itself. Runs on the host only.
export class MissionGame implements HostGame<GameProtocol> {
  private mission = MISSIONS[0]!.id
  private extra: SpecialistKind | null = null
  private players: Player[] = []
  private owners: Owners = {}
  private proposal: Proposal | null = null
  private round = 0
  private world: World | null = null
  private tree: SaveTree = EMPTY_TREE
  private host = ''
  private owed = 0
  private changes = 0

  static restore(save: GameSave): MissionGame {
    const game = new MissionGame()
    const { world, ...shared } = structuredClone(save)
    Object.assign(game, shared)
    game.world = world && World.restore(compile(game.joined), world)
    return game
  }

  get revision(): number {
    return this.changes + Math.floor((this.world?.time ?? 0) / REPLICATED_EVERY)
  }

  step(seconds: number): void {
    if (!this.world) return
    this.owed += seconds
    while (this.owed >= TICK_SECONDS) {
      const wasPlaying = this.world.outcome === 'playing'
      this.world.step(TICK_SECONDS)
      if (wasPlaying && this.world.outcome === 'won') countWon(missionById(this.mission)!)
      this.owed -= TICK_SECONDS
      if (isAutomaticDue(this.tree, this.world)) this.keep(addAutomatic(this.tree, this.world, Date.now(), this.proposal?.save))
    }
  }

  add(id: string, name: string, { handheld }: Arrival): boolean {
    if (this.players.length >= MAX_PLAYERS) return false
    this.players.push({ id, name: cleanName(name), away: false, handheld: handheld === true })
    this.changes++
    return true
  }

  has(id: string): boolean {
    return this.playerOf(id) !== undefined
  }

  nameOf(id: string): string | undefined {
    return this.playerOf(id)?.name
  }

  // During a mission the place stays, and anyone may take over the specialists.
  disconnect(id: string): void {
    this.changes++
    this.withdraw(id)
    if (this.world) this.setAway(id, true)
    else this.forget(id)
  }

  reconnect(id: string): void {
    this.setAway(id, false)
  }

  holdPlacesBut(id: string): void {
    for (const player of this.players) player.away = player.id !== id
  }

  claimHost(id: string): void {
    this.host = id
  }

  setInput(): void {}

  act(id: string, asked: Action): void {
    const action = actionSchema.safeParse(asked).data
    if (!action || !this.has(id)) return
    switch (action.do) {
      case 'choose':
        if (id === this.host) this.choose(action.mission)
        return
      case 'extra':
        if (id === this.host) this.takeAlong(action.kind)
        return
      case 'start':
        if (id === this.host) this.start(action.keepPlan)
        return
      case 'lobby':
        if (id === this.host) this.backToLobby()
        return
      case 'claim':
        return this.claim(id, action.kind)
      case 'give':
        return this.give(id, action.kind, action.to)
      case 'order':
        if (this.owners[action.kind] === id) this.world?.order(action.kind, action.command)
        return
      case 'prepare':
      case 'retarget':
      case 'forget':
        if (this.owners[action.kind] === id && this.world) changePlan(this.world, action, [])
        return
      case 'forgetAll':
      case 'meet':
      case 'unmeet':
      case 'launch':
      case 'stop':
      case 'keep':
      case 'discard':
        if (this.world)
          changePlan(
            this.world,
            action,
            this.kinds.filter((kind) => this.owners[kind] === id),
          )
        return
      case 'save':
        return this.addNamedSave()
      case 'load':
        return this.vote(id, action.save)
      case 'rename':
        return this.keep(renameSave(this.tree, action.save, action.name))
      case 'remove':
        if (id === this.host) this.remove(action.save)
        return
    }
  }

  snapshotFor(id: string): Snapshot {
    const { mission, extra, players, owners, proposal, round, host, tree, world } = this
    return {
      selfId: id,
      host,
      mission,
      extra,
      players,
      owners,
      proposal,
      round,
      saves: outlineOf(tree),
      world: world && lighten(world.save()),
    }
  }

  successor(): string | null {
    const others = this.players.filter(({ id, away }) => id !== this.host && !away)
    return (others.find(({ handheld }) => !handheld) ?? others[0])?.id ?? null
  }

  hearing(): Map<string, Map<string, number>> {
    return new Map()
  }

  save(): GameSave {
    const { mission, extra, players, owners, proposal, round, tree, world } = this
    return structuredClone({ mission, extra, players, owners, proposal, round, tree, world: world?.save() ?? null })
  }

  private playerOf(id: string): Player | undefined {
    return this.players.find((player) => player.id === id)
  }

  private get kinds(): SpecialistKind[] {
    const team = missionById(this.mission)!.team.map(({ specialist }) => specialist)
    return this.extra ? [...team, this.extra] : team
  }

  private get joined(): MissionJson {
    return withExtra(missionById(this.mission)!, this.extra)
  }

  private setAway(id: string, away: boolean): void {
    const player = this.playerOf(id)
    if (player) player.away = away
    this.changes++
  }

  private forget(id: string): void {
    this.players = this.players.filter((player) => player.id !== id)
    for (const kind of this.kinds) if (this.owners[kind] === id) delete this.owners[kind]
  }

  private choose(mission: string): void {
    if (this.world || !missionById(mission)) return
    this.mission = mission
    this.extra = null
    this.owners = {}
    this.changes++
  }

  private takeAlong(extra: SpecialistKind | null): void {
    if (this.world || (extra && !extrasFor(missionById(this.mission)!).includes(extra))) return
    if (this.extra && this.extra !== extra) delete this.owners[this.extra]
    this.extra = extra
    this.changes++
  }

  // Also starts the mission over, in a new branch. Specialists nobody chose go to whoever has the fewest.
  private start(keepPlan = false): void {
    const playing = this.players.filter(({ away }) => !away)
    if (!playing.length) return
    for (const kind of this.kinds) {
      if (playing.some(({ id }) => id === this.owners[kind])) continue
      const held = (id: string) => this.kinds.filter((each) => this.owners[each] === id).length
      delete this.owners[kind]
      this.owners[kind] = playing.reduce((least, player) => (held(player.id) < held(least.id) ? player : least)).id
    }
    const { joined } = this
    const plan = keepPlan && this.world ? this.world.wholePlan : []
    this.world = new World(compile(joined))
    this.world.takeUp(plan)
    countStarted(joined)
    Object.assign(this, { tree: { ...this.tree, current: null }, proposal: null, owed: 0 })
    this.round++
    this.changes++
  }

  private backToLobby(): void {
    this.world = null
    this.tree = EMPTY_TREE
    this.proposal = null
    for (const { id, away } of this.players) if (away) this.forget(id)
    this.changes++
  }

  private claim(id: string, kind: SpecialistKind): void {
    const owner = this.owners[kind]
    if (!this.kinds.includes(kind) || (owner && this.playerOf(owner)?.away === false)) return
    this.owners[kind] = id
    this.changes++
  }

  // To another player, or to whoever wants them before the mission starts.
  private give(id: string, kind: SpecialistKind, to: string | null): void {
    if (this.owners[kind] !== id) return
    if (to !== null && this.playerOf(to)?.away !== false) return
    if (to === null && this.world) return
    if (to === null) delete this.owners[kind]
    else this.owners[kind] = to
    this.changes++
  }

  private keep(tree: SaveTree): void {
    this.tree = tree
    this.changes++
  }

  private addNamedSave(): void {
    if (this.world?.outcome !== 'playing') return
    this.world.saves++
    const added = addNamed(this.tree, this.world, Date.now())
    if (added) this.keep(added)
    else this.world.saves--
  }

  private remove(save: number): void {
    if (this.proposal?.save === save) this.proposal = null
    this.keep(removeSave(this.tree, save))
  }

  private withdraw(id: string): void {
    if (!this.proposal) return
    const votes = this.proposal.votes.filter((voter) => voter !== id)
    this.proposal = votes.length ? { ...this.proposal, votes } : null
  }

  // Proposing another save replaces the proposal. A second vote takes the first one back.
  private vote(id: string, save: number): void {
    if (!this.world || !this.tree.saves.some((each) => each.id === save)) return
    this.changes++
    const votes = this.proposal?.save === save ? this.proposal.votes : []
    if (votes.includes(id)) return this.withdraw(id)
    this.proposal = { save, votes: [...votes, id] }
    const present = this.players.filter(({ away }) => !away).length
    if (this.proposal.votes.length <= present / 2) return
    this.keep(loadSave(this.tree, this.world, save, Date.now())!)
    this.proposal = null
  }
}

export const missionGames: HostGameFactory<GameProtocol, MissionGame> = {
  create: () => new MissionGame(),
  restore: (save) => MissionGame.restore(save),
}
