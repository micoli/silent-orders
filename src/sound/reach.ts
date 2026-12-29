import { distance } from '../shared/geometry/polygon'
import type { Place } from './cues'

// Full volume up to the first distance, nothing from the second, in cells.
export const REACH = { full: 5, none: 16 }

export const levelAt = (gap: number): number => Math.min(1, Math.max(0, (REACH.none - gap) / (REACH.none - REACH.full)))

export const gapTo = (listeners: Place[], source: Place): number =>
  Math.min(Infinity, ...listeners.map((each) => Math.hypot(distance(each, source), each.z - source.z)))
