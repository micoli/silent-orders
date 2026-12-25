import type { SpecialistKind } from '../shared/mission/schema'
import type { Command } from '../shared/world/commands'
import type { Guard } from '../shared/world/guard'
import type { Specialist } from '../shared/world/specialist'
import type { World } from '../shared/world/world'

export type Request =
  | { do: 'order'; kind: SpecialistKind; command: Command }
  | { do: 'prepare'; kind: SpecialistKind; command: Command | null }
  | { do: 'launch' }
  | { do: 'save' }
  | { do: 'load' }

export interface Bodies {
  specialists: Specialist[]
  guards: Map<number, Guard>
}

// What makes a mission go on: this machine alone, or a game shared with others.
export interface Driver {
  readonly world: World
  // Where everyone was one step earlier, to draw what happens in between.
  readonly before: Bodies
  readonly canLoad: boolean
  // Whether time belongs to several players, and so never stops.
  readonly shared: boolean
  // Whether this player gives orders to a specialist.
  owns: (kind: SpecialistKind) => boolean
  // Lets time pass and returns how far it is between the last two steps, from 0 to 1.
  advance: (seconds: number) => number
  // Returns whether it can be done, as far as this machine knows.
  request: (request: Request) => boolean
}

export const bodiesOf = ({ specialists, guards }: World): Bodies => ({
  specialists: specialists.map((who) => ({ ...who })),
  guards: new Map(guards.map((guard) => [guard.id, { ...guard }])),
})
