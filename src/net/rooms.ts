import {
  createTrysteroTransport,
  guardedSavedGames,
  type HostStart,
  indexedDbSavedGames,
  loadSavedGame,
  type Persist,
  type Transport,
} from '@micoli/p2p-game'
import { compressedTransport } from './compressedTransport'
import { GameSession } from './gameSession'
import type { Arrival, GameProtocol } from './protocol'
import { createTabsTransport } from './tabsTransport'

const games = guardedSavedGames(indexedDbSavedGames<GameProtocol>('silent-orders'))

// Tabs of one browser instead of the network.
const isLocal = import.meta.env.DEV && new URLSearchParams(location.search).has('tabs')

const transportTo = (code: string): Transport<GameProtocol> =>
  compressedTransport(isLocal ? createTabsTransport(code) : createTrysteroTransport<GameProtocol>('silent-orders', code))

// Kept for the player who hosted, and nobody else who would open the same address.
const slotOf = (code: string, { token }: Arrival) => `${code}/${token}`

const keepAs =
  (code: string, arrival: Arrival): Persist<GameProtocol> =>
  (replica, selfId) =>
    void games.save(slotOf(code, arrival), { replica, selfId, savedAt: Date.now() })

export interface OpenRoom {
  code: string
  session: GameSession
  leave: () => Promise<void>
}

const open = (code: string, arrival: Arrival, start: HostStart<GameProtocol> | null): OpenRoom => {
  const session = new GameSession(transportTo(code), arrival, start, keepAs(code, arrival))
  return {
    code,
    session,
    leave: async () => {
      await session.leave()
      await games.clear(slotOf(code, arrival))
    },
  }
}

export const hostGame = (code: string, arrival: Arrival): OpenRoom => open(code, arrival, arrival)

// A host who comes back finds the game as it was; anyone else asks for a place.
export const joinGame = async (code: string, arrival: Arrival): Promise<OpenRoom> =>
  open(code, arrival, await loadSavedGame(games, slotOf(code, arrival)))
