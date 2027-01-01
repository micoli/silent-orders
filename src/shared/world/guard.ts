import { angleGap, angleTo, radians } from '../geometry/angle'
import { distance } from '../geometry/polygon'
import { type Mission, needsSuit } from '../mission/compile'
import type { GuardKind, Spot, Stop } from '../mission/schema'
import { canSee, type Eye } from '../space/sight'
import { type Body, bodyAt, heightOf } from './body'
import { CAMERA_CONE, CONE, DOG_CONE, DRIVER_CONE, DRONE_CONE, EYES, HEALTH, MACHINE_HEALTH } from './rules'
import { chestOf } from './specialist'

export type GuardState = 'calm' | 'suspicion' | 'alert' | 'search'

export type Machine = 'camera' | 'drone'

// Whoever watches: a person, on foot or in a vehicle, a dog or a machine.
export interface Guard extends Body {
  id: number
  kind: GuardKind | Machine | 'dog'
  machine: boolean
  // Only said of a mission with a vacuum.
  suit: boolean
  // How many degrees a camera turns.
  sweep: number
  // The seat they have in a vehicle, and where they look from it, in radians from its front.
  ride: { vehicle: number; seat: number; facing: number; aboard: boolean } | null
  // Crying is said of a tied guard who is awake.
  // Said of reinforcements brought by an event, which do not count as those of the alarm.
  scripted?: boolean
  condition: 'up' | 'stunned' | 'crying' | 'dead'
  state: GuardState
  // From 0 to 1, how close they are to recognising someone.
  detection: number
  patrol: Stop[]
  stop: number
  wait: number
  // The guard they walk behind, if any.
  leader: number | null
  // Where the last thing that caught their attention was.
  focus: Spot
  // Seconds left to look or to search.
  timer: number
  // Seconds since they last saw their target.
  unseen: number
  reload: number
  repath: number
  // The alarm they are running to.
  errand: number | null
  wakesIn: number
  tied: boolean
  // Makes no noise, even awake. Only said of a tied guard.
  gagged: boolean
  // Seconds before their next cry.
  cryIn: number
  // Seconds spent freeing a tied guard.
  untying: number
  // Whether another guard already found this body.
  found: boolean
  carried: boolean
  // Whether someone already took their uniform.
  stripped: boolean
  // Whether someone already took their supplies.
  looted: boolean
  health: number
  // What a stone makes them look at, and for how long.
  glance: { at: Spot; left: number } | null
  // Seconds during which they ignore more talk or stones.
  weary: number
  // Called by an alarm: they leave once calm again.
  reinforcement: boolean
  // Seconds during which they ignore holograms, once calm.
  jaded: number
  // Said of a camera: it calls nobody, and the team sees through it.
  hacked: boolean
  // Seconds during which a camera or a drone sees nothing.
  blind: number
}

export const newGuard = (id: number, kind: Guard['kind'], patrol: Stop[], leader: number | null = null): Guard => {
  const first = patrol[0]!
  const facing = first.facing !== undefined ? radians(first.facing) : patrol[1] ? angleTo(first, patrol[1]) : 0
  return {
    ...bodyAt(first, facing),
    id,
    kind,
    machine: false,
    suit: false,
    sweep: 0,
    ride: null,
    condition: 'up',
    state: 'calm',
    detection: 0,
    patrol,
    stop: 0,
    wait: first.wait,
    leader,
    focus: { level: first.level, x: first.x, y: first.y },
    timer: 0,
    unseen: 0,
    reload: 0,
    repath: 0,
    errand: null,
    wakesIn: 0,
    tied: false,
    gagged: false,
    cryIn: 0,
    untying: 0,
    found: false,
    carried: false,
    stripped: false,
    looted: false,
    health: HEALTH,
    glance: null,
    weary: 0,
    reinforcement: false,
    jaded: 0,
    hacked: false,
    blind: 0,
  }
}

// How much higher than a pair of eyes a machine looks from.
const RAISED = { camera: 0.95, drone: 2.2 }

const newMachine = (id: number, kind: Machine, patrol: Stop[], sweep = 0): Guard => {
  const machine = newGuard(id, kind, patrol)
  return { ...machine, machine: true, sweep, health: MACHINE_HEALTH, z: heightOf(machine.level) + RAISED[kind] }
}

type Watch = Pick<Mission, 'guards' | 'vehicles' | 'cameras' | 'drones' | 'dogs' | 'airRooms' | 'links'>

// In the order of `watchersOf`, which names them.
export const guardsOf = (mission: Watch): Guard[] => {
  const { guards, vehicles, cameras, drones, dogs } = mission
  const all: Guard[] = []
  for (const { kind, patrol, followers } of guards) {
    const leader = all.length
    const suit = needsSuit(mission, patrol)
    all.push({ ...newGuard(leader, kind, patrol), suit })
    for (let i = 0; i < followers; i++) all.push({ ...newGuard(all.length, 'patroller', patrol, leader + i), suit })
  }
  vehicles.forEach(({ patrol, crew }, vehicle) => {
    const { level, x, y } = patrol[0]!
    const suit = needsSuit(mission, patrol)
    crew.forEach(({ kind, facing }, seat) => {
      const guard = newGuard(all.length, kind, [{ level, x, y, wait: 0 }])
      all.push({ ...guard, suit, ride: { vehicle, seat, facing: radians(facing), aboard: true } })
    })
  })
  for (const { sweep, ...at } of cameras) all.push(newMachine(all.length, 'camera', [{ ...at, wait: 0 }], sweep))
  for (const { patrol } of drones) all.push(newMachine(all.length, 'drone', patrol))
  // Last, so that the numbers of the others do not move.
  for (const { master } of dogs) all.push(newGuard(all.length, 'dog', all[master]!.patrol, master))
  return all
}

export const isDog = ({ kind }: Pick<Guard, 'kind'>): boolean => kind === 'dog'

export const guardEye = ({ x, y, z }: Body): Eye => ({ x, y, z: z + EYES.standing })

export const coneOf = ({ kind, ride }: Pick<Guard, 'kind' | 'ride'>) => {
  if (kind === 'dog') return DOG_CONE
  if (kind === 'camera') return CAMERA_CONE
  if (kind === 'drone') return DRONE_CONE
  return ride?.aboard && ride.seat === 0 ? DRIVER_CONE : CONE
}

// So close that nobody needs to be looked at to be felt.
export const TOUCHING = 0.6

// The zone of the vision cone a body is in, null when the guard cannot see it. Closer than `around`, it counts as in the cone.
export const zoneOf = (mission: Mission, guard: Guard, body: Body, low: boolean, around = TOUCHING): 'near' | 'far' | null => {
  const { near, far, degrees } = coneOf(guard)
  const gap = distance(guard, body)
  if (gap > far) return null
  const isFelt = !guard.machine && gap <= around
  if (!isFelt && Math.abs(angleGap(angleTo(guard, body), guard.facing)) > radians(degrees) / 2) return null
  if (!canSee(mission, guardEye(guard), chestOf(body, low))) return null
  return gap <= near ? 'near' : 'far'
}
