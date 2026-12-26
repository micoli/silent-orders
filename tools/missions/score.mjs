import { watchersOf } from '../../src/shared/mission/watch.ts'

// How hard a mission is, from its size and the games of the simulated player.
export const scoreOf = (mission, played) => {
  const misses = (6 - (played.sloppy ?? 2)) * 0.5 + (1 - played.steady / played.games) * 2
  return watchersOf(mission).length * 0.35 + (played.time / 60) * 0.9 + misses
}
