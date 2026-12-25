import { distance } from '../shared/geometry/polygon'
import type { Guard } from '../shared/world/guard'
import type { World } from '../shared/world/world'

// How close to a specialist a guard out of sight is still heard, in cells.
export const EARSHOT = 8

export const isHeard = ({ sightings, specialists }: World, guard: Guard): boolean => {
  if (sightings.get(guard.id)?.visible) return true
  return specialists.some((who) => who.condition === 'up' && Math.hypot(distance(who, guard), who.z - guard.z) <= EARSHOT)
}
