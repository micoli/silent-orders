import type { SpecialistKind } from '../mission/schema'
import type { Command } from './commands'
import type { PlanItem } from './plan'
import { changePlan, type PlanChange } from './planChange'
import { TICK_SECONDS } from './rules'
import type { World } from './world'

// All that a player alone can do to the world.
export type Deed = { do: 'order'; kind: SpecialistKind; command: Command } | PlanChange | { do: 'takeUp'; items: PlanItem[] }

export interface Entry {
  tick: number
  deed: Deed
}

export const tickOf = ({ time }: World): number => Math.round(time / TICK_SECONDS)

const toCentimetres = (value: number) => Math.round(value * 100) / 100

const roundedCommand = (command: Command): Command => {
  if (command.do === 'walk') return { ...command, to: roundedSpot(command.to) }
  if (!('target' in command) || !('at' in command.target)) return command
  return { ...command, target: { at: roundedSpot(command.target.at) } }
}

const roundedSpot = <T extends { x: number; y: number }>(spot: T): T => ({ ...spot, x: toCentimetres(spot.x), y: toCentimetres(spot.y) })

// Applied rounded as well as recorded, so that a replay gives exactly the same.
export const rounded = <T extends Deed>(deed: T): T => ('command' in deed ? { ...deed, command: roundedCommand(deed.command) } : deed)

export const applyDeed = (world: World, deed: Deed): boolean => {
  if (deed.do === 'order') return world.order(deed.kind, deed.command)
  if (deed.do !== 'takeUp') {
    return changePlan(
      world,
      deed,
      world.specialists.map(({ kind }) => kind),
    )
  }
  world.takeUp(deed.items)
  return true
}
