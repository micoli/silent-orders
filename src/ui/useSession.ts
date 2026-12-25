import { useSyncExternalStore } from 'react'
import type { GameSession } from '../net/gameSession'

export const useSession = (session: GameSession) =>
  useSyncExternalStore(
    (listener) => session.subscribe(listener),
    () => session.latest,
  )
