import { angleGap, angleTo, radians } from '../geometry/angle'
import { distance } from '../geometry/polygon'
import type { Mission } from '../mission/compile'
import type { GuardKind, MissionJson, Spot, Stop } from '../mission/schema'
import { canSee, type Eye } from '../space/sight'
import { type Body, bodyAt } from './body'
import { CONE, EYES, HEALTH } from './rules'
import { chestOf } from './specialist'

export type GuardState = 'calm' | 'suspicion' | 'alert' | 'search'

export interface Guard extends Body {
  id: number
  kind: GuardKind
  // Crying is said of a tied guard who is awake.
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
  // Seconds before their next cry.
  cryIn: number
  // Seconds spent freeing a tied guard.
  untying: number
  // Whether another guard already found this body.
  found: boolean
  carried: boolean
  // Whether someone already took their uniform.
  stripped: boolean
  health: number
  // What a stone makes them look at, and for how long.
  glance: { at: Spot; left: number } | null
  // Seconds during which they ignore more talk or stones.
  weary: number
  // Called by an alarm: they leave once calm again.
  reinforcement: boolean
}

export const newGuard = (id: number, kind: GuardKind, patrol: Stop[], leader: number | null = null): Guard => {
  const first = patrol[0]!
  const facing = first.facing !== undefined ? radians(first.facing) : patrol[1] ? angleTo(first, patrol[1]) : 0
  return {
    ...bodyAt(first, facing),
    id,
    kind,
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
    cryIn: 0,
    untying: 0,
    found: false,
    carried: false,
    stripped: false,
    health: HEALTH,
    glance: null,
    weary: 0,
    reinforcement: false,
  }
}

export const guardsOf = (guards: MissionJson['guards']): Guard[] => {
  const all: Guard[] = []
  for (const { kind, patrol, followers } of guards) {
    const leader = all.length
    all.push(newGuard(leader, kind, patrol))
    for (let i = 0; i < followers; i++) all.push(newGuard(all.length, 'patroller', patrol, leader + i))
  }
  return all
}

export const guardEye = ({ x, y, z }: Body): Eye => ({ x, y, z: z + EYES.standing })

const HALF_CONE = radians(CONE.degrees) / 2
// So close that nobody needs to be looked at to be felt.
export const TOUCHING = 0.6

// The zone of the vision cone a body is in, null when the guard cannot see it. Closer than `around`, it counts as in the cone.
export const zoneOf = (mission: Mission, guard: Guard, body: Body, low: boolean, around = TOUCHING): 'near' | 'far' | null => {
  const gap = distance(guard, body)
  if (gap > CONE.far) return null
  if (gap > around && Math.abs(angleGap(angleTo(guard, body), guard.facing)) > HALF_CONE) return null
  if (!canSee(mission, guardEye(guard), chestOf(body, low))) return null
  return gap <= CONE.near ? 'near' : 'far'
}
