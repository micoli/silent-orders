import { lerp } from '../shared/geometry/segment'
import { airlocksOf, type Mission } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import { type WatchName, watchersOf } from '../shared/mission/watch'
import type { Target } from '../shared/world/commands'
import { guardsOf } from '../shared/world/guard'
import type { HackDevice } from './walkthrough'

// A camera is a guard for the rules, with an id of its own.
export const targetOf = (mission: Mission, device: HackDevice): Target =>
  'camera' in device ? { guard: watchersOf(mission).indexOf(`camera ${device.camera}`) } : device

export const placeOf = (mission: Mission, device: HackDevice): Spot => {
  if ('airlock' in device) {
    const { from, to } = airlocksOf(mission)[device.airlock]!
    return { level: from.level, ...lerp(from, to, 0.5) }
  }
  if ('alarm' in device) return mission.alarms[device.alarm]!
  if ('camera' in device) return mission.cameras[device.camera]!
  const { level, door } = mission.locks[device.lock]!
  return { level, ...lerp(door.a, door.b, 0.5) }
}

export type WatcherName = WatchName | `dog ${number}`

// `watchersOf` leaves out the dogs, which come last.
export const namesOf = (mission: Mission): WatcherName[] => [...watchersOf(mission), ...mission.dogs.map((_, i) => `dog ${i}` as const)]

// The id of a dog in the game, from its place in the dogs of the mission.
export const dogIdOf = (mission: Mission, dog: number): number => guardsOf(mission).length - mission.dogs.length + dog
