import { distance } from '../shared/geometry/polygon'
import type { Guard, GuardState } from '../shared/world/guard'
import { VACUUM } from '../shared/world/rules'
import type { World } from '../shared/world/world'

export interface RadioCall {
  caller: Guard
  heard: Guard[]
}

const NONE: RadioCall[] = []
// Time going further than this at once comes from a save.
const LONGEST_GAP = 2
// How far the one a listener looks for may have moved since the call, and a listener themself.
const DRIFT = 2
const STRAYED = 1

// Tells the calls of guards in suits from the state: someone turns to alert, and others around start searching the same spot.
export class RadioWatch {
  private readonly last = new Map<number, { state: GuardState; timer: number }>()
  private time: number | null = null

  read({ mission, guards, time }: World): RadioCall[] {
    if (!mission.airRooms || time === this.time) return NONE
    const follows = this.time !== null && time > this.time && time - this.time <= LONGEST_GAP
    this.time = time
    let calls = NONE
    for (const caller of guards) {
      if (!follows || !this.isCalling(caller)) continue
      const heard = guards.filter((guard) => guard !== caller && this.hasHeard(guard, caller))
      if (heard.length) calls = [...calls, { caller, heard }]
    }
    this.keep(guards)
    return calls
  }

  private isCalling({ id, machine, suit, condition, state }: Guard): boolean {
    const before = this.last.get(id)
    return !machine && suit && condition === 'up' && state === 'alert' && !!before && before.state !== 'alert'
  }

  private hasHeard(guard: Guard, caller: Guard): boolean {
    const before = this.last.get(guard.id)
    if (
      !before ||
      guard.machine ||
      guard.kind === 'dog' ||
      guard.condition !== 'up' ||
      guard.state !== 'search' ||
      guard.timer <= before.timer
    )
      return false
    if (distance(guard.focus, caller.focus) > DRIFT) return false
    return Math.hypot(distance(guard, caller), guard.z - caller.z) <= VACUUM.radio + STRAYED
  }

  private keep(guards: Guard[]): void {
    for (const { id, state, timer } of guards) {
      const record = this.last.get(id)
      if (!record) this.last.set(id, { state, timer })
      else {
        record.state = state
        record.timer = timer
      }
    }
  }
}
