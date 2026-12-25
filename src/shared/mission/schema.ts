import { z } from 'zod'

export const ERAS = ['1943', 'cold-war', '2020s'] as const
export const SPECIALISTS = ['infiltrator', 'marksman', 'sapper', 'diver', 'spy', 'technician'] as const
export const MAX_WIDTH = 80
export const MAX_HEIGHT = 60

const coordinate = z.number().min(0).max(Math.max(MAX_WIDTH, MAX_HEIGHT))
const pair = z.tuple([coordinate, coordinate])

const rectangle = z.strictObject({ x: coordinate, y: coordinate, width: z.number().positive(), height: z.number().positive() })
const polygon = z.strictObject({ points: z.array(pair).min(3) })
const shape = z.union([rectangle, polygon])

const spot = z.strictObject({ level: z.number().int().min(0), x: coordinate, y: coordinate })

// A room is closed by walls along its outline and by a ceiling. A wall stands on its own; a fence stops people, not sight.
// A door is an opening in whatever wall or fence it runs along.
const level = z.strictObject({
  floors: z.array(shape).default([]),
  rooms: z.array(z.strictObject({ name: z.string().min(1), shape })).default([]),
  walls: z.array(z.strictObject({ from: pair, to: pair })).default([]),
  fences: z.array(z.strictObject({ from: pair, to: pair })).default([]),
  doors: z.array(z.strictObject({ from: pair, to: pair })).default([]),
  furniture: z.array(z.strictObject({ model: z.string().min(1), shape: rectangle, height: z.number().positive() })).default([]),
})

export const missionSchema = z.strictObject({
  format: z.literal(1),
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.strictObject({ fr: z.string().min(1), en: z.string().min(1) }),
  era: z.enum(ERAS),
  width: z.number().int().min(4).max(MAX_WIDTH),
  height: z.number().int().min(4).max(MAX_HEIGHT),
  team: z
    .array(z.strictObject({ specialist: z.enum(SPECIALISTS), start: spot }))
    .min(2)
    .max(6),
  // The first level is outdoors: all of it is floor. The next ones only have the floors and rooms they list.
  levels: z.array(level).min(1).max(3),
  links: z.array(z.strictObject({ kind: z.enum(['ladder', 'stairs']), from: spot, to: spot })).default([]),
  extraction: z.strictObject({ level: z.number().int().min(0), shape }),
})

export type MissionJson = z.infer<typeof missionSchema>
export type LevelJson = MissionJson['levels'][number]
export type ShapeJson = z.infer<typeof shape>
export type SpecialistKind = (typeof SPECIALISTS)[number]
export type Spot = z.infer<typeof spot>
