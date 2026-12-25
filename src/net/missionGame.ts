import type { HostGame, HostGameFactory } from '@micoli/p2p-game'
import { compile } from '../shared/mission/compile'
import { MISSIONS, missionById } from '../shared/mission/missions'
import type { SpecialistKind } from '../shared/mission/schema'
import { TICK_SECONDS } from '../shared/world/rules'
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
  private players: Player[] = []
  private owners: Owners = {}
  private votes: string[] = []
  private round = 0
  private world: World | null = null
  private kept: GameSave['kept'] = null
  private host = ''
  private owed = 0
  private changes = 0

  static restore(save: GameSave): MissionGame {
    const game = new MissionGame()
    const { world, ...shared } = structuredClone(save)
    Object.assign(game, shared)
    game.world = world && World.restore(compile(missionById(save.mission)!), world)
    return game
  }

  get revision(): number {
    return this.changes + Math.floor((this.world?.time ?? 0) / REPLICATED_EVERY)
  }

  step(seconds: number): void {
    if (!this.world) return
    this.owed += seconds
    while (this.owed >= TICK_SECONDS) {
      this.world.step(TICK_SECONDS)
      this.owed -= TICK_SECONDS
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
    this.votes = this.votes.filter((voter) => voter !== id)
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
      case 'start':
        if (id === this.host) this.start()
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
        if (this.owners[action.kind] === id) this.world?.prepare(action.kind, action.command)
        return
      case 'launch':
        return this.world?.launch()
      case 'save':
        return this.keep()
      case 'load':
        return this.vote(id)
    }
  }

  snapshotFor(id: string): Snapshot {
    const { mission, players, owners, votes, round, host, kept, world } = this
    return { selfId: id, host, mission, players, owners, votes, round, canLoad: kept !== null, world: world && lighten(world.save()) }
  }

  successor(): string | null {
    const others = this.players.filter(({ id, away }) => id !== this.host && !away)
    return (others.find(({ handheld }) => !handheld) ?? others[0])?.id ?? null
  }

  hearing(): Map<string, Map<string, number>> {
    return new Map()
  }

  save(): GameSave {
    const { mission, players, owners, votes, round, kept, world } = this
    return structuredClone({ mission, players, owners, votes, round, kept, world: world?.save() ?? null })
  }

  private playerOf(id: string): Player | undefined {
    return this.players.find((player) => player.id === id)
  }

  private get kinds(): SpecialistKind[] {
    return missionById(this.mission)!.team.map(({ specialist }) => specialist)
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
    this.owners = {}
    this.changes++
  }

  // Also starts the mission over. Specialists nobody chose go to whoever has the fewest.
  private start(): void {
    const playing = this.players.filter(({ away }) => !away)
    if (!playing.length) return
    for (const kind of this.kinds) {
      if (playing.some(({ id }) => id === this.owners[kind])) continue
      const held = (id: string) => this.kinds.filter((each) => this.owners[each] === id).length
      delete this.owners[kind]
      this.owners[kind] = playing.reduce((least, player) => (held(player.id) < held(least.id) ? player : least)).id
    }
    this.world = new World(compile(missionById(this.mission)!))
    Object.assign(this, { kept: null, votes: [], owed: 0 })
    this.round++
    this.changes++
  }

  private backToLobby(): void {
    this.world = null
    this.kept = null
    this.votes = []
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

  private keep(): void {
    if (this.world?.outcome !== 'playing') return
    this.world.saves++
    this.kept = this.world.save()
    this.votes = []
    this.changes++
  }

  // A second vote takes the first one back.
  private vote(id: string): void {
    if (!this.world || !this.kept) return
    this.votes = this.votes.includes(id) ? this.votes.filter((voter) => voter !== id) : [...this.votes, id]
    this.changes++
    const present = this.players.filter(({ away }) => !away).length
    if (this.votes.length <= present / 2) return
    const { saves } = this.world
    this.world.adopt(structuredClone(this.kept))
    this.world.saves = Math.max(saves, this.kept.saves)
    this.votes = []
  }
}

export const missionGames: HostGameFactory<GameProtocol, MissionGame> = {
  create: () => new MissionGame(),
  restore: (save) => MissionGame.restore(save),
}
