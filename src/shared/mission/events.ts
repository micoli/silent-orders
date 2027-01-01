import { z } from 'zod'

const coordinate = z.number().min(0)
const spot = z.strictObject({ level: z.number().int().min(0), x: coordinate, y: coordinate })
const rectangle = z.strictObject({ x: coordinate, y: coordinate, width: z.number().positive(), height: z.number().positive() })
const zone = z.strictObject({ level: z.number().int().min(0), shape: rectangle })
const stop = spot.extend({ wait: z.number().min(0).default(0), facing: z.number().min(-360).max(360).optional() })
const index = z.number().int().min(0)
const text = z.strictObject({ fr: z.string().min(1), en: z.string().min(1) })

const trigger = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('objective'), objective: index }),
  // A charge on a detonator is in place.
  z.strictObject({ kind: z.literal('laid'), objective: index }),
  zone.extend({ kind: z.literal('zone') }),
  // A guard, by their number in the game, walks into the zone.
  zone.extend({ kind: z.literal('guard'), guard: index }),
  // Since the first order.
  z.strictObject({ kind: z.literal('time'), seconds: z.number().positive() }),
])

const effect = z.discriminatedUnion('kind', [
  // They come in where those of the alarm do, and search around `focus`.
  z.strictObject({ kind: z.literal('reinforcements'), count: z.number().int().min(1).max(6), focus: spot }),
  // A guard, by their number in the game, takes another patrol.
  z.strictObject({ kind: z.literal('relief'), guard: index, patrol: z.array(stop).min(1) }),
  z.strictObject({ kind: z.literal('objective'), objective: index }),
  zone.extend({ kind: z.literal('extraction') }),
  // A vehicle of a convoy comes in.
  z.strictObject({ kind: z.literal('convoy'), vehicle: index }),
  // The mission is lost unless the objective is done when this takes effect: the warning is its countdown.
  z.strictObject({ kind: z.literal('deadline'), objective: index }),
  // Arms, as the radio speaks, the charge laid on the objective, which blows after the warning. Lost if none is laid by then.
  z.strictObject({ kind: z.literal('fuse'), objective: index }),
  z.strictObject({ kind: z.literal('rearm'), alarm: index.optional(), lock: index.optional() }),
])

export const eventSchema = z.strictObject({
  trigger,
  // Seconds between the radio message and what it announces.
  warning: z.number().min(0).default(30),
  message: text,
  effects: z.array(effect).min(1),
})

export type MissionEvent = z.infer<typeof eventSchema>
export type Effect = MissionEvent['effects'][number]

// Nothing to fire in a mission won in time.
export const isDeadline = ({ effects }: MissionEvent): boolean => effects.every(({ kind }) => kind === 'deadline')

// Whether a charge laid on the objective waits for an event to arm it.
export const isTimed = (events: MissionEvent[], objective: number): boolean =>
  events.some(({ effects }) => effects.some((effect) => effect.kind === 'fuse' && effect.objective === objective))
