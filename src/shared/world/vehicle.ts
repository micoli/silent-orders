import { radians } from '../geometry/angle'
import { CATALOG } from '../mission/catalog'
import type { Mission } from '../mission/compile'
import type { MissionJson, Spot, Stop } from '../mission/schema'
import { VEHICLES } from '../mission/vehicles'
import { nearestFree } from '../space/path'
import { type Body, bodyAt, halt, spotOf } from './body'
import type { Guard } from './guard'

export interface Vehicle extends Body {
  id: number
  model: string
  patrol: Stop[]
  stop: number
  wait: number
  convoy?: boolean
  // Not on the map yet.
  away?: boolean
}

export const vehiclesOf = (vehicles: MissionJson['vehicles']): Vehicle[] =>
  vehicles.map(({ model, patrol, convoy }, id) => {
    const [first, second] = [patrol[0]!, patrol[1]]
    const facing = first.facing !== undefined ? radians(first.facing) : second ? Math.atan2(second.y - first.y, second.x - first.x) : 0
    const vehicle = { ...bodyAt(first, facing), id, model, patrol, stop: 0, wait: first.wait }
    return convoy ? { ...vehicle, convoy, away: true } : vehicle
  })

export const sizeOf = ({ model }: { model: string }) => CATALOG.get(model)!

export const seatAt = ({ level, x, y, facing, model }: Vehicle, seat: number): Spot => {
  const { right, ahead } = VEHICLES[model]!.seats[seat]!
  const [cos, sin] = [Math.cos(facing), Math.sin(facing)]
  return { level, x: x + cos * ahead - sin * right, y: y + sin * ahead + cos * right }
}

// The point of its length, along its middle, closest to a spot.
export const closestOnVehicle = (vehicle: Vehicle, { x, y }: { x: number; y: number }): { x: number; y: number } => {
  const half = sizeOf(vehicle).depth / 2
  const [cos, sin] = [Math.cos(vehicle.facing), Math.sin(vehicle.facing)]
  const along = Math.max(-half, Math.min(half, (x - vehicle.x) * cos + (y - vehicle.y) * sin))
  return { x: vehicle.x + cos * along, y: vehicle.y + sin * along }
}

export const isAboard = ({ ride }: Pick<Guard, 'ride'>): boolean => !!ride?.aboard

// Puts whoever is aboard in their seat, looking their own way unless something caught their attention.
export const seatCrew = (vehicle: Vehicle, guards: Guard[]): void => {
  for (const guard of guards) {
    if (guard.ride?.vehicle !== vehicle.id || !guard.ride.aboard) continue
    Object.assign(guard, seatAt(vehicle, guard.ride.seat), { moving: false })
    if (guard.state === 'calm') guard.facing = vehicle.facing + guard.ride.facing
  }
}

// Beside their seat, on their side of the vehicle.
export const doorOf = (mission: Mission, vehicle: Vehicle, seat: number): Spot => {
  const { level, x, y } = seatAt(vehicle, seat)
  const side = (VEHICLES[vehicle.model]!.seats[seat]!.right > 0 ? 1 : -1) * (sizeOf(vehicle).width / 2 + 0.4)
  const beside = { level, x: x - Math.sin(vehicle.facing) * side, y: y + Math.cos(vehicle.facing) * side }
  return nearestFree(mission, beside) ?? nearestFree(mission, { level, x, y }) ?? { level, x, y }
}

export const stepOff = ({ mission, vehicles }: { mission: Mission; vehicles: Vehicle[] }, guard: Guard): void => {
  const { ride } = guard
  if (!ride?.aboard) return
  ride.aboard = false
  halt(guard)
  Object.assign(guard, spotOf(doorOf(mission, vehicles[ride.vehicle]!, ride.seat)))
}
