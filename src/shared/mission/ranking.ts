import ranking from './ranking.json'
import { baseIdOf } from './variant'

// From 1, the easiest. A training ground, like any mission outside the list, gets 0.
export const rankOf = (id: string): number => ranking.ranked.indexOf(baseIdOf(id)) + 1
