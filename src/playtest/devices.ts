import { lerp } from '../shared/geometry/segment'
import type { Mission } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import { watchersOf } from '../shared/mission/watch'
import type { Target } from '../shared/world/commands'
import type { Device } from './walkthrough'

// A camera is a guard for the rules, with an id of its own.
export const targetOf = (mission: Mission, device: Device): Target =>
  'camera' in device ? { guard: watchersOf(mission).indexOf(`camera ${device.camera}`) } : device

export const placeOf = (mission: Mission, device: Device): Spot => {
  if ('alarm' in device) return mission.alarms[device.alarm]!
  if ('camera' in device) return mission.cameras[device.camera]!
  const { level, door } = mission.locks[device.lock]!
  return { level, ...lerp(door.a, door.b, 0.5) }
}
