import { z } from 'zod'
import { SPECIALISTS, type SpecialistKind } from '../mission/schema'
import { ARM_REACH, DROWN_REACH, RIFLE, type SUPPLIES, TAKE_REACH } from './rules'

const spot = z.strictObject({ level: z.number().int().min(0).max(2), x: z.number().min(0).max(80), y: z.number().min(0).max(80) })

export const ABILITY_NAMES = ['knife', 'stun', 'tie', 'gag', 'carry', 'shoot', 'take', 'loot', 'heal', 'revive', 'uniform', 'talk', 'stone', 'cut', 'trap', 'charge', 'grenade', 'snipe', 'disable', 'drown'] as const // biome-ignore format: a list
export type Ability = (typeof ABILITY_NAMES)[number]

const targetSchema = z.union([
  z.strictObject({ guard: z.number().int() }),
  z.strictObject({ teammate: z.enum(SPECIALISTS) }),
  z.strictObject({ objective: z.number().int().min(0) }),
  z.strictObject({ alarm: z.number().int().min(0) }),
  z.strictObject({ lock: z.number().int().min(0) }),
  z.strictObject({ at: spot }),
])
export type Target = z.infer<typeof targetSchema>

// All a player can ask of a specialist. Checked by the host, since it may come from another player's machine.
export const commandSchema = z.discriminatedUnion('do', [
  z.strictObject({ do: z.literal('walk'), to: spot, running: z.boolean() }),
  z.strictObject({ do: z.literal('crawl') }),
  z.strictObject({ do: z.literal('drop') }),
  z.strictObject({ do: z.enum(ABILITY_NAMES), target: targetSchema }),
])
export type Command = z.infer<typeof commandSchema>
export type Use = Extract<Command, { target: Target }>

export interface AbilityRule {
  // The only specialist who has it, absent when all do.
  only?: SpecialistKind
  on: 'guard' | 'teammate' | 'objective' | 'device' | 'fence' | 'ground'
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

export const ABILITIES: Record<Ability, AbilityRule> = {
  knife: { only: 'infiltrator', on: 'guard', reach: ARM_REACH, upright: true, seconds: 0, confirm: true },
  stun: { only: 'infiltrator', on: 'guard', reach: ARM_REACH, upright: true, seconds: 0 },
  tie: { only: 'infiltrator', on: 'guard', reach: ARM_REACH, seconds: 3 },
  gag: { only: 'infiltrator', on: 'guard', reach: ARM_REACH, seconds: 2 },
  carry: { only: 'infiltrator', on: 'guard', reach: ARM_REACH, upright: true, seconds: 0 },
  uniform: { only: 'spy', on: 'guard', reach: ARM_REACH, seconds: 2 },
  talk: { only: 'spy', on: 'guard', reach: 1.6, upright: true, seconds: Number.POSITIVE_INFINITY },
  stone: { only: 'spy', on: 'ground', reach: 10, far: true, seconds: 0 },
  cut: { only: 'sapper', on: 'fence', reach: ARM_REACH, seconds: 3 },
  trap: { only: 'sapper', on: 'ground', reach: ARM_REACH, seconds: 2, supply: 'traps' },
  charge: { only: 'sapper', on: 'objective', reach: ARM_REACH, seconds: 3, confirm: true },
  grenade: { only: 'sapper', on: 'ground', reach: 8, far: true, seconds: 0.3, supply: 'grenades', confirm: true },
  snipe: { only: 'marksman', on: 'guard', reach: RIFLE.reach, far: true, seconds: 1.5, supply: 'cartridges', confirm: true },
  disable: { only: 'technician', on: 'device', reach: ARM_REACH, seconds: 3 },
  drown: { only: 'diver', on: 'guard', reach: DROWN_REACH, seconds: 0.5, confirm: true },
  shoot: { on: 'guard', reach: 8, far: true, seconds: 0.4, supply: 'bullets', confirm: true },
  take: { on: 'objective', reach: TAKE_REACH, seconds: 0.5 },
  loot: { on: 'guard', reach: ARM_REACH, seconds: 2 },
  heal: { on: 'teammate', reach: ARM_REACH, seconds: 2, supply: 'medkits' },
  revive: { on: 'teammate', reach: ARM_REACH, seconds: 4 },
}

export const abilitiesOf = (kind: SpecialistKind): Ability[] =>
  (Object.keys(ABILITIES) as Ability[]).filter((ability) => (ABILITIES[ability].only ?? kind) === kind)
