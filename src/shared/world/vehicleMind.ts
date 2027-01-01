import { angleGap, angleTo, radians } from '../geometry/angle'
import { distance } from '../geometry/polygon'
import { VEHICLES } from '../mission/vehicles'
import type { Guard } from './guard'
import { startSearch } from './guardMind'
import { VEHICLE } from './rules'
import { isAboard, seatCrew, sizeOf, type Vehicle } from './vehicle'
import type { World } from './world'

const turnTo = (vehicle: Vehicle, angle: number, seconds: number): boolean => {
  const gap = angleGap(angle, vehicle.facing)
  const most = VEHICLE.turn * seconds
  vehicle.facing += Math.sign(gap) * Math.min(Math.abs(gap), most)
  return Math.abs(gap) <= most
}

// Nobody is run over: the driver waits for whoever is in front to move away.
const isBlocked = ({ specialists, wards }: World, vehicle: Vehicle): boolean => {
  const { width, depth } = sizeOf(vehicle)
  const [cos, sin] = [Math.cos(vehicle.facing), Math.sin(vehicle.facing)]
  return [...specialists, ...wards].some(({ level, x, y }) => {
    const [dx, dy] = [x - vehicle.x, y - vehicle.y]
    const ahead = dx * cos + dy * sin
    return level === vehicle.level && ahead > 0 && ahead < depth / 2 + VEHICLE.gap && Math.abs(dy * cos - dx * sin) < width / 2 + 0.3
  })
}

const drive = (world: World, vehicle: Vehicle, seconds: number): void => {
  const goal = vehicle.patrol[vehicle.stop]!
  const gap = distance(vehicle, goal)
  if (gap > 0.01) {
    if (!turnTo(vehicle, angleTo(vehicle, goal), seconds) || isBlocked(world, vehicle)) return
    const reach = Math.min(gap, VEHICLES[vehicle.model]!.speed * seconds)
    vehicle.x += ((goal.x - vehicle.x) / gap) * reach
    vehicle.y += ((goal.y - vehicle.y) / gap) * reach
    vehicle.moving = true
    if (reach === gap) vehicle.wait = goal.wait
    return
  }
  if (goal.facing !== undefined) turnTo(vehicle, radians(goal.facing), seconds)
  if (vehicle.patrol.length === 1) return
  vehicle.wait -= seconds
  if (vehicle.wait > 0 || (vehicle.convoy && vehicle.stop === vehicle.patrol.length - 1)) return
  vehicle.stop = (vehicle.stop + 1) % vehicle.patrol.length
}

const isReady = (crew: Guard[]): boolean =>
  crew.some(({ ride }) => ride!.seat === 0) && crew.every((guard) => isAboard(guard) && guard.state === 'calm')

// Drives on while the driver and all who can still stand are aboard and calm, and carries them along.
export const stepVehicle = (world: World, vehicle: Vehicle, seconds: number): void => {
  vehicle.moving = false
  if (vehicle.away) return
  const crew = world.guards.filter(({ ride, condition }) => ride?.vehicle === vehicle.id && condition === 'up')
  const fighting = crew.find(({ state }) => state === 'alert')
  if (fighting) for (const guard of crew) if (isAboard(guard) && guard !== fighting) startSearch(world, guard, fighting.focus)
  if (vehicle.convoy || isReady(crew)) drive(world, vehicle, seconds)
  seatCrew(vehicle, crew)
}
