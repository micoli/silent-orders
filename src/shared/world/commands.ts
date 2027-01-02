import { z } from 'zod'
import { type MissionJson, SPECIALISTS, type SpecialistKind } from '../mission/schema'
import { ARM_REACH, DROWN_REACH, HACK, HOLOGRAM, PULSE, REFILL_SECONDS, RIFLE, STEAK, type SUPPLIES, TAKE_REACH, WARD } from './rules'

const spot = z.strictObject({ level: z.number().int().min(0).max(2), x: z.number().min(0).max(80), y: z.number().min(0).max(80) })

export const ABILITY_NAMES = ['knife', 'stun', 'tie', 'gag', 'bind', 'haul', 'carry', 'shoot', 'take', 'loot', 'heal', 'revive', 'uniform', 'talk', 'stone', 'cut', 'trap', 'charge', 'detonate', 'grenade', 'snipe', 'disable', 'drown', 'refill', 'railgun', 'pulse', 'hologram', 'hack', 'escort', 'steak'] as const // biome-ignore format: a list
export type Ability = (typeof ABILITY_NAMES)[number]

const targetSchema = z.union([
  z.strictObject({ guard: z.number().int() }),
  z.strictObject({ teammate: z.enum(SPECIALISTS) }),
  z.strictObject({ objective: z.number().int().min(0) }),
  z.strictObject({ alarm: z.number().int().min(0) }),
  z.strictObject({ lock: z.number().int().min(0) }),
  z.strictObject({ airlock: z.number().int().min(0) }),
  z.strictObject({ station: z.number().int().min(0) }),
  z.strictObject({ panel: z.number().int().min(0) }),
  z.strictObject({ ward: z.number().int().min(0) }),
  z.strictObject({ at: spot }),
])
export type Target = z.infer<typeof targetSchema>

// All a player can ask of a specialist. Checked by the host, since it may come from another player's machine.
export const commandSchema = z.discriminatedUnion('do', [
  z.strictObject({ do: z.literal('walk'), to: spot, running: z.boolean() }),
  z.strictObject({ do: z.literal('crawl') }),
  z.strictObject({ do: z.literal('drop') }),
  // Tells the wards in one's charge to stay where they are.
  z.strictObject({ do: z.literal('wait') }),
  z.strictObject({ do: z.enum(ABILITY_NAMES), target: targetSchema }),
])
export type Command = z.infer<typeof commandSchema>
export type Use = Extract<Command, { target: Target }>

export interface AbilityRule {
  // The only specialists who have it, absent when all do.
  only?: SpecialistKind | SpecialistKind[]
  // Those who do not have it although the others do.
  never?: SpecialistKind
  // Absent when all eras have it.
  eras?: MissionJson['era'][]
  on: 'guard' | 'teammate' | 'objective' | 'device' | 'station' | 'fence' | 'ground' | 'ward'
  reach: number
  // Done from afar, as long as nothing stands in between.
  far?: boolean
  // Cannot be done lying down.
  upright?: boolean
  // How long it takes once close enough.
  seconds: number
  supply?: keyof typeof SUPPLIES
  // Noisy or lethal.
  confirm?: boolean
}

const BEFORE_2350: MissionJson['era'][] = ['1943', 'cold-war', '2020s']

export const ABILITIES: Record<Ability, AbilityRule> = {
  knife: { only: 'infiltrator', on: 'guard', reach: ARM_REACH, upright: true, seconds: 0, confirm: true },
  stun: { only: ['infiltrator', 'handler'], on: 'guard', reach: ARM_REACH, upright: true, seconds: 0 },
  tie: { only: ['infiltrator', 'handler'], on: 'guard', reach: ARM_REACH, seconds: 3 },
  gag: { only: ['infiltrator', 'handler'], on: 'guard', reach: ARM_REACH, seconds: 2 },
  // Ties up and gags in one go.
  bind: { only: ['infiltrator', 'handler'], on: 'guard', reach: ARM_REACH, seconds: 5 },
  // Ties up, gags and shoulders in one go.
  haul: { only: ['infiltrator', 'handler'], on: 'guard', reach: ARM_REACH, upright: true, seconds: 5 },
  carry: { only: ['infiltrator', 'handler'], on: 'guard', reach: ARM_REACH, upright: true, seconds: 0 },
  uniform: { only: 'spy', on: 'guard', reach: ARM_REACH, seconds: 2 },
  talk: { only: 'spy', on: 'guard', reach: 1.6, upright: true, seconds: Number.POSITIVE_INFINITY },
  stone: { only: 'spy', eras: BEFORE_2350, on: 'ground', reach: 10, far: true, seconds: 0 },
  cut: { only: 'sapper', on: 'fence', reach: ARM_REACH, seconds: 3 },
  trap: { only: 'sapper', on: 'ground', reach: ARM_REACH, seconds: 2, supply: 'traps' },
  charge: { only: 'sapper', on: 'objective', reach: ARM_REACH, seconds: 3, confirm: true },
  // Fires from anywhere all the charges laid on a detonator.
  detonate: { only: 'sapper', on: 'objective', reach: Number.POSITIVE_INFINITY, far: true, seconds: 0.5, confirm: true },
  grenade: { only: 'sapper', eras: BEFORE_2350, on: 'ground', reach: 8, far: true, seconds: 0.3, supply: 'grenades', confirm: true },
  snipe: {
    only: 'marksman',
    eras: BEFORE_2350,
    on: 'guard',
    reach: RIFLE.reach,
    far: true,
    seconds: 1.5,
    supply: 'cartridges',
    confirm: true,
  },
  disable: { only: 'technician', eras: BEFORE_2350, on: 'device', reach: ARM_REACH, seconds: 3 },
  drown: { only: 'diver', on: 'guard', reach: DROWN_REACH, seconds: 0.5, confirm: true },
  escort: { on: 'ward', reach: ARM_REACH, seconds: WARD.take },
  steak: { only: 'handler', eras: BEFORE_2350, on: 'ground', reach: STEAK.reach, far: true, seconds: 0.5, supply: 'steaks' },
  shoot: { never: 'handler', on: 'guard', reach: 8, far: true, seconds: 0.4, supply: 'bullets', confirm: true },
  take: { on: 'objective', reach: TAKE_REACH, seconds: 0.5 },
  loot: { on: 'guard', reach: ARM_REACH, seconds: 2 },
  heal: { on: 'teammate', reach: ARM_REACH, seconds: 2, supply: 'medkits' },
  revive: { on: 'teammate', reach: ARM_REACH, seconds: 4 },
  refill: { eras: ['2350'], on: 'station', reach: ARM_REACH, seconds: REFILL_SECONDS },
  railgun: {
    only: 'marksman',
    eras: ['2350'],
    on: 'guard',
    reach: RIFLE.reach,
    far: true,
    seconds: 1.5,
    supply: 'cartridges',
    confirm: true,
  },
  pulse: { only: 'sapper', eras: ['2350'], on: 'ground', reach: PULSE.reach, far: true, seconds: 0.3, supply: 'grenades' },
  hologram: { only: 'spy', eras: ['2350'], on: 'ground', reach: HOLOGRAM.reach, far: true, seconds: 0 },
  hack: { only: 'technician', eras: ['2350'], on: 'device', reach: HACK.reach, far: true, seconds: 3 },
}

export const isOfEra = (ability: Ability, era: MissionJson['era']): boolean => ABILITIES[ability].eras?.includes(era) ?? true

export const hasAbility = (kind: SpecialistKind, era: MissionJson['era'], ability: Ability): boolean =>
  [ABILITIES[ability].only ?? kind].flat().includes(kind) && ABILITIES[ability].never !== kind && isOfEra(ability, era)

export const abilitiesOf = (kind: SpecialistKind, era: MissionJson['era']): Ability[] =>
  (Object.keys(ABILITIES) as Ability[]).filter((ability) => hasAbility(kind, era, ability))
