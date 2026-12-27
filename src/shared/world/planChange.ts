import type { SpecialistKind } from '../mission/schema'
import type { Command } from './commands'
import type { World } from './world'

// All a player can change in the plan.
export type PlanChange =
  | { do: 'prepare'; kind: SpecialistKind; command: Command; after: number | null }
  | { do: 'retarget'; kind: SpecialistKind; step: number; command: Command }
  | { do: 'forget'; kind: SpecialistKind; step: number }
  // Forgets the steps of the specialists of this player.
  | { do: 'forgetAll' }
  | { do: 'meet'; after: number | null }
  | { do: 'unmeet'; rendezvous: number }
  | { do: 'launch' }
  | { do: 'stop' }
  // Once the plan is finished.
  | { do: 'keep' }
  | { do: 'discard' }

// `mine` are the specialists of whoever asks. Returns whether it can be done.
export const changePlan = (world: World, change: PlanChange, mine: SpecialistKind[]): boolean => {
  switch (change.do) {
    case 'prepare':
      return world.prepare(change.kind, change.command, change.after)
    case 'retarget':
      return world.retarget(change.kind, change.step, change.command)
    case 'forget':
      return world.forget(change.kind, change.step)
    case 'forgetAll':
      world.forgetAll(mine)
      return true
    case 'meet':
      return world.meet(change.after)
    case 'unmeet':
      return world.unmeet(change.rendezvous)
    case 'launch':
      return world.launch()
    case 'stop':
      world.stop()
      return true
    case 'keep':
      return world.keepPlan()
    case 'discard':
      return world.discardPlan()
  }
}
