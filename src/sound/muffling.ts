import { carries, LEVEL_HEIGHT, type Mission } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import type { Place } from './cues'

export const spotAt = ({ x, y, z }: Place): Spot => ({ level: Math.round(z / LEVEL_HEIGHT), x, y })

// What comes from the vacuum, or from beyond a hull, as heard by someone looking at another place.
export const isMuffled = (mission: Mission, source: Place, listener: Place): boolean =>
  !!mission.airRooms && !carries(mission, spotAt(source), spotAt(listener))
