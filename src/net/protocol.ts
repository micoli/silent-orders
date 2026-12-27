import type { Arrival as BaseArrival, Protocol } from '@micoli/p2p-game'
import { z } from 'zod'
import { SPECIALISTS, type SpecialistKind } from '../shared/mission/schema'
import { commandSchema } from '../shared/world/commands'
import { NAME_LENGTH, type SaveOutline, type SaveTree } from '../shared/world/saveTree'
import type { WorldState } from '../shared/world/world'

export interface Arrival extends BaseArrival {
  // Phones host a game less well: a computer takes over first.
  handheld?: boolean
}

const kind = z.enum(SPECIALISTS)
const save = z.number().int()
const planItem = z.number().int().min(0)

// Whatever comes from another machine is checked before the host acts on it.
export const actionSchema = z.discriminatedUnion('do', [
  z.strictObject({ do: z.literal('choose'), mission: z.string().max(40) }),
  z.strictObject({ do: z.literal('extra'), kind: kind.nullable() }),
  z.strictObject({ do: z.literal('start'), keepPlan: z.boolean().optional() }),
  z.strictObject({ do: z.literal('lobby') }),
  z.strictObject({ do: z.literal('claim'), kind }),
  z.strictObject({ do: z.literal('give'), kind, to: z.string().max(40).nullable() }),
  z.strictObject({ do: z.literal('order'), kind, command: commandSchema }),
  z.strictObject({ do: z.literal('prepare'), kind, command: commandSchema, after: planItem.nullable() }),
  z.strictObject({ do: z.literal('retarget'), kind, step: planItem, command: commandSchema }),
  z.strictObject({ do: z.literal('forget'), kind, step: planItem }),
  z.strictObject({ do: z.literal('forgetAll') }),
  z.strictObject({ do: z.literal('meet'), after: planItem.nullable() }),
  z.strictObject({ do: z.literal('unmeet'), rendezvous: planItem }),
  z.strictObject({ do: z.literal('launch') }),
  z.strictObject({ do: z.literal('stop') }),
  z.strictObject({ do: z.literal('keep') }),
  z.strictObject({ do: z.literal('discard') }),
  z.strictObject({ do: z.literal('save') }),
  z.strictObject({ do: z.literal('load'), save }),
  z.strictObject({ do: z.literal('rename'), save, name: z.string().max(NAME_LENGTH) }),
  z.strictObject({ do: z.literal('remove'), save }),
])
export type Action = z.infer<typeof actionSchema>

export interface Player {
  id: string
  name: string
  // Whether their connection is lost for now.
  away: boolean
  handheld: boolean
}

export type Owners = Partial<Record<SpecialistKind, string>>

// The save a player asks the others to load, and who agrees.
export interface Proposal {
  save: number
  votes: string[]
}

interface Shared {
  mission: string
  // Who comes along on top of the team of the mission.
  extra: SpecialistKind | null
  players: Player[]
  owners: Owners
  proposal: Proposal | null
}

export interface Snapshot extends Shared {
  selfId: string
  host: string
  // How many times a mission was started, so that a new one is told from the one before.
  round: number
  saves: SaveOutline
  // Null before the mission starts.
  world: WorldState | null
}

export interface GameSave extends Shared {
  round: number
  world: WorldState | null
  tree: SaveTree
}

export interface GameProtocol extends Protocol {
  arrival: Arrival
  snapshot: Snapshot
  input: null
  action: Action
  save: GameSave
}
