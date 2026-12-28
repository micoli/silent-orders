import { insidePolygon } from '../shared/geometry/polygon'
import type { Mission } from '../shared/mission/compile'
import type { Spot, SurfaceKind } from '../shared/mission/schema'
import type { Ground } from './catalog'

const GROUND_OF: Record<SurfaceKind, Ground> = {
  grass: 'grass',
  dirt: 'dirt',
  sand: 'sand',
  snow: 'snow',
  road: 'hard',
  concrete: 'hard',
  wood: 'wood',
  tile: 'hard',
  carpet: 'dirt',
  metal: 'metal',
  regolith: 'sand',
  deck: 'metal',
  water: 'sand',
  space: 'sand',
}

// What someone walks on: what is drawn on top wins.
export const groundAt = (mission: Mission, spot: Spot): Ground => {
  const { rooms, surfaces } = mission.levels[spot.level]!
  const room = rooms.findLast(({ points }) => insidePolygon(points, spot))
  if (room) return GROUND_OF[room.floor]
  const surface = surfaces.findLast(({ points }) => insidePolygon(points, spot))
  if (surface) return GROUND_OF[surface.kind]
  return spot.level === 0 ? GROUND_OF[mission.ground] : 'hard'
}
