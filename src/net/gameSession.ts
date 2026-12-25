import { type HostStart, PeerSession, type Persist, type SessionState, type Transport } from '@micoli/p2p-game'
import { TICK_SECONDS } from '../shared/world/rules'
import { type MissionGame, missionGames } from './missionGame'
import type { Arrival, GameProtocol, Snapshot } from './protocol'

export type GameState = SessionState<Snapshot>

export class GameSession extends PeerSession<GameProtocol, MissionGame> {
  // An unchanged snapshot is not sent again, and a screen opened late would miss it.
  latest: GameState = { snapshot: null, error: null }

  constructor(
    transport: Transport<GameProtocol>,
    arrival: Arrival,
    start: HostStart<GameProtocol> | null,
    persist?: Persist<GameProtocol>,
  ) {
    super(transport, arrival, start, { factory: missionGames, persist, tickHz: 1 / TICK_SECONDS })
    this.subscribe((state) => {
      this.latest = state
    })
  }
}
