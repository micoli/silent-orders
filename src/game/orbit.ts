import * as THREE from 'three'
import { insidePolygon } from '../shared/geometry/polygon'
import type { Mission } from '../shared/mission/compile'
import { chance } from './variation'

export const SPACE_COLOUR = 0x05070d

// Told from what the mission already says: without air, a deck for ground or open space on the map.
export const isOrbital = ({ airRooms, ground, levels }: Mission): boolean =>
  !!airRooms && (ground === 'deck' || levels[0]!.surfaces.some(({ kind }) => kind === 'space'))

// Far enough for the widest view from any point of the map.
export const STAR_MARGIN = 48
const STARS_PER_CELL = 0.22
const DIMMEST = 0.35

const isOpen = ({ width, height, levels }: Mission, x: number, y: number): boolean => {
  if (x < 0 || y < 0 || x > width || y > height) return true
  const { rooms, surfaces } = levels[0]!
  if (rooms.some(({ points }) => insidePolygon(points, { x, y }))) return false
  return surfaces.findLast(({ points }) => insidePolygon(points, { x, y }))?.kind === 'space'
}

// Where the stars are, three numbers each, and how bright each is; the same for every player.
export const starsOf = (mission: Mission): { positions: Float32Array; colours: Float32Array } => {
  const [width, height] = [mission.width + 2 * STAR_MARGIN, mission.height + 2 * STAR_MARGIN]
  const positions: number[] = []
  const colours: number[] = []
  for (let i = 0; i < width * height * STARS_PER_CELL; i++) {
    const x = chance(i, 1, 11) * width - STAR_MARGIN
    const y = chance(i, 2, 12) * height - STAR_MARGIN
    if (!isOpen(mission, x, y)) continue
    const isWithin = x >= 0 && y >= 0 && x <= mission.width && y <= mission.height
    // Over the open space painted on the map, under the land around it.
    positions.push(x, isWithin ? 0.028 : -0.03, y)
    const light = DIMMEST + (1 - DIMMEST) * chance(i, 3, 13) ** 2
    colours.push(light, light, Math.min(1, light * 1.12))
  }
  return { positions: new Float32Array(positions), colours: new Float32Array(colours) }
}

export const createStars = (mission: Mission): THREE.Points => {
  const { positions, colours } = starsOf(mission)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  return new THREE.Points(geometry, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true }))
}

export const spaceMaterial = (): THREE.Material => new THREE.MeshBasicMaterial({ color: SPACE_COLOUR })
