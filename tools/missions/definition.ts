import { z } from 'zod'
import { type Walkthrough, walkthroughProblems } from '../../src/playtest/walkthrough.ts'
import { missionSchema, SPECIALISTS, SURFACES } from '../../src/shared/mission/schema.ts'
import { ROOMS } from './rooms.ts'

const level = missionSchema.shape.levels.element
const segment = level.shape.doors.unwrap().element
const rectangle = z.strictObject({ x: z.number(), y: z.number(), width: z.number().positive(), height: z.number().positive() })

// The four sides of a rectangle, for an enclosure.
const line = z.union([segment, z.strictObject({ ring: rectangle })])

const roomTypes = Object.keys(ROOMS) as [keyof typeof ROOMS, ...(keyof typeof ROOMS)[]]
const room = level.shape.rooms.unwrap().element.extend({
  // Chooses the furniture, and the floor unless one is given.
  type: z.enum(roomTypes),
  floor: z.enum(SURFACES).optional(),
})

const plan = level.extend({
  rooms: z.array(room).default([]),
  walls: z.array(line).default([]),
  fences: z.array(line).default([]),
  // Placed at random where nothing gets in the way.
  scatter: z.array(z.strictObject({ model: z.string().min(1), count: z.number().int().positive() })).default([]),
})

const who = z.enum(SPECIALISTS)
const index = z.number().int().min(0)
const place = z.union([z.tuple([z.number(), z.number()]), z.tuple([z.number(), z.number(), index])])

const devices = [z.strictObject({ alarm: index }), z.strictObject({ lock: index }), z.strictObject({ camera: index })] as const

const step = z.union([
  z.strictObject({ who, go: place }),
  z.strictObject({ who, take: index }),
  z.strictObject({ who, charge: index }),
  z.strictObject({ who, cut: place }),
  z.strictObject({ who, stun: index }),
  z.strictObject({ who, knife: index }),
  z.strictObject({ who, uniform: index }),
  z.strictObject({ who, hide: index, at: place }),
  z.strictObject({ who, snipe: index }),
  z.strictObject({ who, drown: index }),
  z.strictObject({ who, steak: index }),
  z.strictObject({ who, disable: z.union(devices) }),
  z.strictObject({ who, railgun: index }),
  z.strictObject({ who, hack: z.union([...devices, z.strictObject({ airlock: index })]) }),
  z.strictObject({ who, refill: index }),
  z.strictObject({ who, breach: index }),
  z.strictObject({ who, escort: index }),
  z.strictObject({ who, wait: z.literal(true) }),
])

// A mission without what the tools work out: the furniture of its rooms, its scenery and its fast time.
export const definitionSchema = missionSchema
  .omit({ format: true, par: true })
  .extend({
    levels: z.array(plan).min(1).max(3),
    walkthrough: z.array(step).min(1) satisfies z.ZodType<Walkthrough>,
    // Adds the optional objective of ringing no alarm.
    quiet: z.boolean().default(true),
    // Another number, another scattering.
    salt: z.number().int().default(0),
  })
  .superRefine(({ era, team, dogs, walkthrough }, context) => {
    if (team.some(({ specialist }) => specialist === 'handler')) {
      const refuse = (message: string) => context.addIssue({ code: 'custom', message, path: ['team'] })
      if (era === '2350') refuse('There is no dog handler in 2350')
      if (!dogs?.length) refuse('The dog handler only plays a mission with dogs')
    }
    for (const message of walkthroughProblems(era, walkthrough)) context.addIssue({ code: 'custom', message, path: ['walkthrough'] })
  })

export type Definition = z.infer<typeof definitionSchema>
