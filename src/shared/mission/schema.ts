import { z } from 'zod'
import { ITEMS } from './catalog.ts'
import { eventSchema } from './events.ts'

export const ERAS = ['1943', 'cold-war', '2020s', '2350'] as const
// Whose side the guards are on, in 2350 only.
export const FACTIONS = ['alliance', 'tharsis'] as const
export const SPECIALISTS = ['infiltrator', 'marksman', 'sapper', 'diver', 'spy', 'technician', 'handler'] as const
export const GUARDS = ['sentry', 'patroller', 'officer'] as const
export const SURFACES = [
  'grass',
  'dirt',
  'sand',
  'snow',
  'road',
  'concrete',
  'wood',
  'tile',
  'carpet',
  'metal',
  'regolith',
  'deck',
  'water',
  'space',
] as const
export const LANGUAGES = ['fr', 'en'] as const
export const LIGHTS = ['day', 'dusk', 'night'] as const
// Only the infiltrator climbs a marked wall.
export const LINKS = ['ladder', 'stairs', 'climb', 'airlock'] as const
export const WARD_LOOKS = [
  'ambassador',
  'banker',
  'captive',
  'resistant',
  'deportee',
  'prisoner-of-war',
  'airman',
  'mourner',
  'expatriate',
] as const
export const WARD_VOICES = ['man', 'woman'] as const
export const MAX_WARDS = 10
export const MAX_PASSERS = 30
export const MAX_GUARDS = 25
// What a mission may raise it to with `maxGuards`.
export const MAX_CROWD = 35
export const MAX_MACHINES = 12
export const MAX_DOGS = 8
export const MAX_WIDTH = 80
export const MAX_HEIGHT = 60

const coordinate = z.number().min(0).max(Math.max(MAX_WIDTH, MAX_HEIGHT))
const pair = z.tuple([coordinate, coordinate])

const rectangle = z.strictObject({ x: coordinate, y: coordinate, width: z.number().positive(), height: z.number().positive() })
const polygon = z.strictObject({ points: z.array(pair).min(3) })
const shape = z.union([rectangle, polygon])

const spot = z.strictObject({ level: z.number().int().min(0), x: coordinate, y: coordinate })

const text = z.strictObject({ fr: z.string().min(1), en: z.string().min(1) })

// A Wikipedia article on the real history, or the work of fiction, the mission recalls, by its exact title in each language that has one.
const reference = z.strictObject({
  article: z.union([text, text.pick({ fr: true }), text.pick({ en: true })]),
  // How the article relates to the mission.
  note: text,
})

// How many of each a specialist brings; absent, the usual number.
const supplies = z.strictObject({
  bullets: z.number().int().min(0).optional(),
  medkits: z.number().int().min(0).optional(),
  traps: z.number().int().min(0).optional(),
  grenades: z.number().int().min(0).optional(),
  cartridges: z.number().int().min(0).optional(),
  steaks: z.number().int().min(0).optional(),
})

// A place a guard stops at, for `wait` seconds. `facing` is in degrees, 0 to the right of the plan and 90 down it; absent, the guard looks ahead.
const stop = spot.extend({ wait: z.number().min(0).default(0), facing: z.number().min(-360).max(360).optional() })

// A room is closed by walls along its outline and by a ceiling. A wall stands on its own; a fence stops people, not sight.
// Furniture stands on its centre, turned clockwise by quarters; its size comes from the catalogue.
// A door is an opening in whatever wall or fence it runs along. A locked one lets nobody through, guards included, until it is unlocked.
const level = z.strictObject({
  floors: z.array(shape).default([]),
  rooms: z.array(z.strictObject({ name: z.string().min(1), shape, floor: z.enum(SURFACES).default('concrete') })).default([]),
  // Painted over the ground in order; only the diver enters water.
  surfaces: z.array(z.strictObject({ kind: z.enum(SURFACES), shape })).default([]),
  walls: z.array(z.strictObject({ from: pair, to: pair })).default([]),
  fences: z.array(z.strictObject({ from: pair, to: pair })).default([]),
  doors: z.array(z.strictObject({ from: pair, to: pair, locked: z.boolean().optional() })).default([]),
  furniture: z
    .array(z.strictObject({ model: z.string().min(1), x: coordinate, y: coordinate, turn: z.number().int().min(0).max(3).default(0) }))
    .default([]),
})

// A part of a hull, between a compartment and the vacuum, that a charge blows open.
const panel = z.strictObject({ level: z.number().int().min(0), from: pair, to: pair })

// People to take somewhere safe, who move as one. A tied group has to be freed by whoever takes it in charge.
const wardGroup = z.strictObject({
  name: text,
  look: z.enum(WARD_LOOKS),
  voice: z.enum(WARD_VOICES).default('man'),
  tied: z.boolean().default(false),
  members: z.array(spot).min(1).max(MAX_WARDS),
})

// Passers-by who walk a closed route in file, straight from stop to stop, `gap` cells apart. All stop when the first one does.
const crowd = z.strictObject({
  route: z.array(stop).min(2),
  members: z.number().int().min(1).max(MAX_PASSERS),
  gap: z.number().positive(),
})

// Couples and families who wander a closed route, a family being a couple with the number of children given. They hide a specialist as passers-by do.
const strollers = z.strictObject({
  route: z.array(stop).min(2),
  couples: z.number().int().min(1).max(10),
  families: z.array(z.number().int().min(1).max(2)).max(5).optional(),
})

// A hidden objective is unknown to the players until an event reveals it.
const goal = { name: text, optional: z.boolean().default(false), hidden: z.boolean().optional() }

const objective = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('take'), ...goal, item: z.enum(ITEMS), at: spot }),
  // The target is a piece of furniture, which only a charge destroys.
  z.strictObject({
    kind: z.literal('destroy'),
    ...goal,
    target: spot.extend({ model: z.string().min(1), turn: z.number().int().min(0).max(3).default(0) }),
    // Floats above the target from the moment the objective is known.
    item: z.string().min(1).optional(),
    // Its charge waits for the order to fire, which only counts with a convoy within reach of the blast.
    detonator: z.boolean().optional(),
    // No charge is laid before that objective is done: what it is made of.
    needs: z.number().int().min(0).optional(),
    // The stretch of wall the target stands on, which goes with it.
    opens: z.strictObject({ from: pair, to: pair }).optional(),
  }),
  z.strictObject({ kind: z.literal('reach'), ...goal, level: z.number().int().min(0), shape }),
  // Met once enough of a group stands in the zone, all of them unless `minimum` says otherwise.
  z.strictObject({
    kind: z.literal('escort'),
    ...goal,
    group: z.number().int().min(0),
    minimum: z.number().int().min(1).max(MAX_WARDS).optional(),
    // Once safe, they run off the nearest edge of the map and are seen no more.
    scatter: z.boolean().optional(),
    // A stop on the way: done once they stand in the zone, and they can be led on.
    passing: z.boolean().optional(),
    level: z.number().int().min(0),
    shape,
  }),
  // No alarm rung from start to end.
  z.strictObject({ kind: z.literal('quiet'), ...goal }),
])

export const missionSchema = z.strictObject({
  format: z.literal(1),
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: text,
  era: z.enum(ERAS),
  faction: z.enum(FACTIONS).optional(),
  // Aimed at someone's life, which the search filters on.
  assassination: z.boolean().optional(),
  maxGuards: z.number().int().min(MAX_GUARDS).max(MAX_CROWD).optional(),
  // In 2350 only: everything outside the rooms is in the vacuum.
  airless: z.boolean().optional(),
  // The air each specialist has for the vacuum, in seconds.
  air: z.number().positive().optional(),
  ground: z.enum(SURFACES).default('grass'),
  light: z.enum(LIGHTS).default('day'),
  width: z.number().int().min(4).max(MAX_WIDTH),
  height: z.number().int().min(4).max(MAX_HEIGHT),
  // What the players read before they start. In it and in the context, `[Whispering.]` is for the voice only: see intonation.ts.
  briefing: text.optional(),
  // A document of the time, for the mood only. An empty line separates its paragraphs.
  context: text.optional(),
  // Shown under the context, never read aloud.
  references: z.array(reference).min(1).max(3).optional(),
  // The languages both are read aloud in; absent, all of them.
  narration: z.array(z.enum(LANGUAGES)).min(1).optional(),
  // The time to beat for the fast medal, in seconds.
  par: z.number().int().positive().default(600),
  team: z
    .array(z.strictObject({ specialist: z.enum(SPECIALISTS), start: spot, supplies: supplies.optional() }))
    .min(2)
    .max(6),
  // The first level is outdoors: all of it is floor. The next ones only have the floors and rooms they list.
  levels: z.array(level).min(1).max(3),
  links: z.array(z.strictObject({ kind: z.enum(LINKS), from: spot, to: spot })).default([]),
  // A guard with one stop stays there; with several, they walk them in a loop. The followers walk behind.
  guards: z
    .array(z.strictObject({ kind: z.enum(GUARDS), patrol: z.array(stop).min(1), followers: z.number().int().min(0).max(3).default(0) }))
    .default([]),
  // Fixed high up. `facing` is where the middle of its sweep points, `sweep` how many degrees it turns in all.
  cameras: z.array(spot.extend({ facing: z.number().min(-360).max(360), sweep: z.number().min(0).max(180).default(90) })).default([]),
  // They fly straight from stop to stop, over walls and fences, and stay on their level.
  drones: z.array(z.strictObject({ patrol: z.array(stop).min(1) })).default([]),
  // They drive straight from stop to stop. The driver comes first, then the passengers; `facing` is where each looks, in degrees from
  // the front of the vehicle, 90 to its right.
  vehicles: z
    .array(
      z.strictObject({
        model: z.string().min(1),
        patrol: z.array(stop).min(1),
        crew: z
          .array(
            z.strictObject({
              kind: z.enum(['patroller', 'officer']).default('patroller'),
              facing: z.number().min(-180).max(180).default(0),
            }),
          )
          .default([]),
        // Absent until an event brings it in, it drives to its last stop and stays there. It needs no crew.
        convoy: z.boolean().optional(),
      }),
    )
    .default([]),
  // Each follows its master, a guard by their number in the game, and starts where they do.
  dogs: z
    .array(z.strictObject({ master: z.number().int().min(0) }))
    .max(MAX_DOGS)
    .optional(),
  alarms: z.array(spot).default([]),
  airStations: z.array(spot).default([]),
  panels: z.array(panel).default([]),
  wards: z.array(wardGroup).optional(),
  crowds: z.array(crowd).optional(),
  strollers: z.array(strollers).optional(),
  // On top of the extraction, always required.
  objectives: z.array(objective).default([]),
  // Where only an officer's uniform is allowed.
  restricted: z.array(z.strictObject({ level: z.number().int().min(0), shape })).default([]),
  // The guards an alarm calls, and where they come in.
  reinforcements: z.strictObject({ entry: spot, count: z.number().int().min(1).max(6) }).optional(),
  extraction: z.strictObject({ level: z.number().int().min(0), shape }),
  // What happens during the game.
  events: z.array(eventSchema).optional(),
})

export type MissionJson = z.infer<typeof missionSchema>
export type ObjectiveJson = MissionJson['objectives'][number]
export type ReferenceJson = z.infer<typeof reference>
export type Supplies = z.infer<typeof supplies>
export type Faction = (typeof FACTIONS)[number]
export type LinkKind = (typeof LINKS)[number]
export type LevelJson = MissionJson['levels'][number]
export type ShapeJson = z.infer<typeof shape>
export type SpecialistKind = (typeof SPECIALISTS)[number]
export type SurfaceKind = (typeof SURFACES)[number]
export type FurnitureJson = LevelJson['furniture'][number]
export type GuardKind = (typeof GUARDS)[number]
export type CrowdJson = z.infer<typeof crowd>
export type StrollersJson = z.infer<typeof strollers>
export type CameraJson = MissionJson['cameras'][number]
export type DroneJson = MissionJson['drones'][number]
export type VehicleJson = MissionJson['vehicles'][number]
export type WardGroupJson = z.infer<typeof wardGroup>
export type WardLook = (typeof WARD_LOOKS)[number]
export type WardVoice = (typeof WARD_VOICES)[number]
export type Stop = z.infer<typeof stop>
export type Spot = z.infer<typeof spot>
