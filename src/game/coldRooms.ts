import * as THREE from 'three'
import { insidePolygon, type Point } from '../shared/geometry/polygon'
import { distanceToSegment, edgesOf } from '../shared/geometry/segment'
import type { AirRoom, Mission } from '../shared/mission/compile'
import type { Placed } from './props'

// The rooms of a level which lost their air.
export const breachedRooms = ({ airRooms }: Mission, level: number): AirRoom[] =>
  airRooms?.filter((room) => room.level === level && room.compartment === null) ?? []

export const isCold = (rooms: AirRoom[], point: Point): boolean => rooms.some(({ points }) => insidePolygon(points, point))

export const boundsBreached = (rooms: AirRoom[], point: Point): boolean =>
  rooms.some(({ points }) => edgesOf(points).some((edge) => distanceToSegment(edge, point) < 0.05))

const CHILL = new THREE.Color(0.42, 0.52, 0.78)

// Darkens and cools the pieces standing in these rooms, and gives the others their colour back.
export const chill = (props: THREE.Group, rooms: AirRoom[]): void => {
  const color = new THREE.Color()
  for (const mesh of props.children) {
    if (!(mesh instanceof THREE.InstancedMesh) || !mesh.instanceColor) continue
    const colors = mesh.instanceColor
    mesh.userData.warm ??= colors.array.slice()
    colors.array.set(mesh.userData.warm)
    const places: Placed[] = mesh.userData.places
    places.forEach((place, i) => {
      if (!isCold(rooms, place)) return
      mesh.getColorAt(i, color)
      mesh.setColorAt(i, color.multiply(CHILL))
    })
    colors.needsUpdate = true
  }
}
