import type { Mission } from '../mission/compile'
import type { Spot } from '../mission/schema'
import { canWalkStraight, nearestFree } from './path'

const GAP = 1
const RINGS = 3

const around = ({ level, x, y }: Spot): Spot[] =>
  Array.from({ length: RINGS }, (_, i) => i + 1).flatMap((ring) =>
    Array.from({ length: ring * 6 }, (_, step) => {
      const angle = (step / (ring * 6)) * Math.PI * 2
      return { level, x: x + Math.cos(angle) * GAP * ring, y: y + Math.sin(angle) * GAP * ring }
    }),
  )

// Where several people sent to one spot each go: the first on it, the others beside, on the same side of any wall.
export const spreadAround = (mission: Mission, spot: Spot, count: number): Spot[] => {
  const centre = nearestFree(mission, spot) ?? spot
  const beside = around(centre).filter((each) => {
    const free = nearestFree(mission, each)
    return free === each && canWalkStraight(mission, centre.level, centre, each)
  })
  return Array.from({ length: count }, (_, i) => (i ? (beside[i - 1] ?? spot) : spot))
}
