import { z } from 'zod'
import { packSnapshot, unpackSnapshot } from '../net/compressedTransport'
import { missionById } from '../shared/mission/missions'
import { SPECIALISTS } from '../shared/mission/schema'
import { commandSchema } from '../shared/world/commands'
import { keepKept, readKept } from './shelf'

// Far beyond any real game.
const MAX_LINK = 200_000

const id = z.number().int().min(0)
const kind = z.enum(SPECIALISTS)
const after = id.nullable()

const itemSchema = z.union([
  z.strictObject({ id, rendezvous: z.literal(true) }),
  z.strictObject({ id, kind, command: commandSchema, state: z.enum(['ready', 'underway', 'done']) }),
])

const deedSchema = z.discriminatedUnion('do', [
  z.strictObject({ do: z.literal('order'), kind, command: commandSchema }),
  z.strictObject({ do: z.literal('prepare'), kind, command: commandSchema, after }),
  z.strictObject({ do: z.literal('retarget'), kind, step: id, command: commandSchema }),
  z.strictObject({ do: z.literal('forget'), kind, step: id }),
  z.strictObject({ do: z.literal('forgetAll') }),
  z.strictObject({ do: z.literal('meet'), after }),
  z.strictObject({ do: z.literal('unmeet'), rendezvous: id }),
  z.strictObject({ do: z.literal('launch') }),
  z.strictObject({ do: z.literal('stop') }),
  z.strictObject({ do: z.literal('keep') }),
  z.strictObject({ do: z.literal('discard') }),
  z.strictObject({ do: z.literal('takeUp'), items: z.array(itemSchema) }),
])

const replaySchema = z.strictObject({
  version: z.literal(1),
  mission: z.string().refine((mission) => !!missionById(mission)),
  extra: kind.nullable(),
  // When the mission was won.
  ticks: id.max(1_000_000),
  entries: z.array(z.strictObject({ tick: id, deed: deedSchema })),
})

export type Replay = z.infer<typeof replaySchema>

const keyOf = (game: string) => `silent-orders/replays/${game}`

const parse = (value: unknown): Replay | null => replaySchema.safeParse(value).data ?? null

export const isKeptReplay = (value: string): boolean => {
  try {
    return parse(JSON.parse(value)) !== null
  } catch {
    return false
  }
}

// The last game won, null when there is none this version can read.
export const keptReplay = (game: string): Replay | null => {
  try {
    return parse(JSON.parse(readKept(keyOf(game)) ?? 'null'))
  } catch {
    return null
  }
}

export const keepReplay = (game: string, replay: Replay): void => {
  // When it cannot be stored, it can still be watched from the debrief.
  keepKept(keyOf(game), JSON.stringify(replay))
}

export const encodeReplay = async (replay: Replay): Promise<string> =>
  (await packSnapshot(replay)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

export const decodeReplay = async (data: string): Promise<Replay | null> => {
  if (data.length > MAX_LINK) return null
  try {
    return parse(await unpackSnapshot(data.replaceAll('-', '+').replaceAll('_', '/')))
  } catch {
    return null
  }
}
