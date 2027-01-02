import type { SpecialistKind } from '../shared/mission/schema'
import type { Command } from '../shared/world/commands'
import type { Guard } from '../shared/world/guard'
import type { PlanChange } from '../shared/world/planChange'
import type { SaveOutline } from '../shared/world/saveTree'
import type { Specialist } from '../shared/world/specialist'
import type { Vehicle } from '../shared/world/vehicle'
import type { Ward } from '../shared/world/ward'
import type { World } from '../shared/world/world'
import type { Progress } from './progressFile'
import type { Replay } from './replay'

export type Request =
  | { do: 'order'; kind: SpecialistKind; command: Command }
  | PlanChange
  | { do: 'save' }
  | { do: 'load'; save: number }
  | { do: 'rename'; save: number; name: string }
  | { do: 'remove'; save: number }

export interface Bodies {
  wards: Map<number, Ward>
  specialists: Specialist[]
  guards: Map<number, Guard>
  vehicles: Vehicle[]
}

// What makes a mission go on: this machine alone, or a game shared with others.
export interface Driver {
  readonly world: World
  // Where everyone was one step earlier, to draw what happens in between.
  readonly before: Bodies
  readonly saves: SaveOutline
  // Whether time belongs to several players, and so never stops.
  readonly shared: boolean
  // Whether the orders are those of a recorded game, which earns nothing.
  readonly replayed?: boolean
  // When each specialist last got an order of the recorded game, in world time.
  readonly ordered?: ReadonlyMap<SpecialistKind, number>
  // How a recorded game being watched came to its end.
  readonly over?: 'won' | 'stale' | null
  // How much of the recorded game has been watched, from 0 to 1.
  readonly progress?: number
  // Goes to that point of the recorded game.
  seek?: (progress: number) => void
  // The game just won, to be watched again.
  readonly record?: Replay | null
  // Whether this player gives orders to a specialist.
  owns: (kind: SpecialistKind) => boolean
  // Lets time pass and returns how far it is between the last two steps, from 0 to 1.
  advance: (seconds: number) => number
  // Returns whether it can be done, as far as this machine knows.
  request: (request: Request) => boolean
  // Keeps the game for later. Absent when someone else does.
  leave?: () => void
  // The game as it stands, alone, as a progress file holds it. Absent when not kept on this device.
  exportGame?: () => Progress
  // Gives the game up: it is not gone on with next time.
  abandon?: () => void
}

export const bodiesOf = ({ specialists, guards, vehicles, wards }: World): Bodies => ({
  wards: new Map(wards.map((ward) => [ward.id, { ...ward }])),
  specialists: specialists.map((who) => ({ ...who })),
  guards: new Map(guards.map((guard) => [guard.id, { ...guard }])),
  vehicles: vehicles.map((each) => ({ ...each })),
})
