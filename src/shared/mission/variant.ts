import { z } from 'zod'
import { eventSchema } from './events'
import { type MissionJson, missionSchema } from './schema'

const door = missionSchema.shape.levels.element.shape.doors.unwrap().element

// What the evolved version of a mission changes. Everything else is that of the original.
export const variantSchema = z.strictObject({
  base: z.string().min(1),
  briefing: missionSchema.shape.briefing.unwrap(),
  par: z.number().int().positive(),
  team: missionSchema.shape.team.optional(),
  // Added after those of the original, whose numbers in the game they may shift.
  guards: missionSchema.shape.guards.optional(),
  // Doors of the original that are locked in this one.
  locked: z.array(door.pick({ from: true, to: true }).extend({ level: z.number().int().min(0) })).default([]),
  // Added after those of the original.
  objectives: missionSchema.shape.objectives.optional(),
  vehicles: missionSchema.shape.vehicles.optional(),
  // For a mission whose events call more guards, when the original calls none.
  reinforcements: missionSchema.shape.reinforcements,
  // Objectives of the original whose charge waits for the order to fire in this one.
  detonators: z.array(z.number().int().min(0)).default([]),
  events: z.array(eventSchema).min(1),
})

export type VariantJson = z.infer<typeof variantSchema>

const SUFFIX = '-evolved'

export const variantIdOf = (base: string): string => `${base}${SUFFIX}`
export const baseIdOf = (id: string): string => (id.endsWith(SUFFIX) ? id.slice(0, -SUFFIX.length) : id)

const isSame = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1]

export const applyVariant = (base: MissionJson, variant: VariantJson): MissionJson => ({
  ...base,
  id: variantIdOf(base.id),
  briefing: variant.briefing,
  par: variant.par,
  team: variant.team ?? base.team,
  guards: [...base.guards, ...(variant.guards ?? [])],
  levels: base.levels.map((level, i) => ({
    ...level,
    doors: level.doors.map((each) =>
      variant.locked.some((lock) => lock.level === i && isSame(lock.from, each.from) && isSame(lock.to, each.to))
        ? { ...each, locked: true }
        : each,
    ),
  })),
  objectives: [
    ...base.objectives.map((each, i) => (variant.detonators.includes(i) ? { ...each, detonator: true } : each)),
    ...(variant.objectives ?? []),
  ],
  vehicles: [...base.vehicles, ...(variant.vehicles ?? [])],
  events: variant.events,
  ...(variant.reinforcements && { reinforcements: variant.reinforcements }),
})
