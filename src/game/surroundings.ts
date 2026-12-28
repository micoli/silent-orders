import * as THREE from 'three'
import { insideAny, type Point } from '../shared/geometry/polygon'
import type { Mission } from '../shared/mission/compile'
import type { SurfaceKind } from '../shared/mission/schema'
import { extended, landMaterial, MARGIN } from './land'
import { slab } from './levelMesh'
import { createStars, isOrbital } from './orbit'
import { createProps, type Placed } from './props'
import { chance, isWild } from './variation'

// Far enough for a tree not to hide the edge of the map.
const WILD = { from: 3.6, to: 11, step: 3, share: 0.45 }

// What grows around a map which has nothing of its own.
const GROWING: Partial<Record<SurfaceKind, string[]>> = {
  regolith: ['crater', 'rock', 'crater', 'rock'],
  grass: ['tree', 'tree', 'bush'],
  snow: ['snowy-pine', 'snowy-pine', 'rock'],
  sand: ['rock'],
  dirt: ['bush', 'rock'],
}

const outsideOf = ({ width, height }: Mission, { x, y }: Point) => Math.hypot(Math.max(-x, 0, x - width), Math.max(-y, 0, y - height))

export const wildlandOf = (mission: Mission): Placed[] => {
  const growing = GROWING[mission.ground]
  if (!growing) return []
  const { surfaces, furniture } = mission.levels[0]!
  // Nothing planted under a dome grows on the regolith around it.
  const own = mission.ground === 'regolith' ? [] : furniture.map(({ model }) => model).filter(isWild)
  const models = own.length ? own : growing
  const crossed = surfaces.map(({ points }) => extended(points, mission))
  const places: Placed[] = []
  for (let row = -WILD.to; row < mission.height + WILD.to; row += WILD.step) {
    for (let column = -WILD.to; column < mission.width + WILD.to; column += WILD.step) {
      if (chance(column, row, 6) > WILD.share) continue
      const at = { x: column + chance(column, row, 7) * WILD.step, y: row + chance(column, row, 8) * WILD.step }
      const gap = outsideOf(mission, at)
      if (gap < WILD.from || gap > WILD.to || insideAny(crossed, at)) continue
      places.push({ model: models[Math.floor(chance(column, row, 9) * models.length)]!, ...at, turn: 0 })
    }
  }
  return places
}

const landAround = (mission: Mission) => {
  const { width, height, ground } = mission
  const corners = [
    { x: -MARGIN, y: -MARGIN },
    { x: width + MARGIN, y: -MARGIN },
    { x: width + MARGIN, y: height + MARGIN },
    { x: -MARGIN, y: height + MARGIN },
  ]
  const mesh = slab(corners, landMaterial(ground, mission), -0.03)
  mesh.renderOrder = -1
  return mesh
}

// The land around the map, fading into the dark, where nobody goes; in orbit, the stars.
export const createSurroundings = (mission: Mission): THREE.Group => {
  if (isOrbital(mission)) return new THREE.Group().add(createStars(mission))
  const group = new THREE.Group().add(landAround(mission))
  void createProps(wildlandOf(mission), (place) => 0.5 * (1 - outsideOf(mission, place) / MARGIN)).then((props) => {
    for (const mesh of props.children) mesh.castShadow = false
    group.add(props)
  })
  return group
}
