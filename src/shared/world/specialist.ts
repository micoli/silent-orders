import type { MissionJson, SpecialistKind, Spot, Supplies } from '../mission/schema'
import type { Ways } from '../space/path'
import type { Eye } from '../space/sight'
import { type Body, bodyAt, heightOf } from './body'
import type { Use } from './commands'
import { type Loot, lootOf } from './loot'
import {
  AIR,
  CARRY_SPEED,
  CHEST,
  CRAWL_SPEED,
  EYES,
  HEALTH,
  RIFLE,
  RUN_SPEED,
  SWIM_SPEED,
  suppliesOf,
  TEAM_SIGHT,
  VACUUM,
  WALK_SPEED,
} from './rules'

export type Uniform = 'guard' | 'officer'

export interface Specialist extends Body {
  kind: SpecialistKind
  condition: 'up' | 'down' | 'dead'
  // Not yet given an order: no guard notices them, so that the map can be studied first.
  waiting: boolean
  health: number
  // Seconds left to be revived.
  downLeft: number
  // In the water, under it.
  crawling: boolean
  // Whether they are in the water.
  wet: boolean
  // Seconds they can still spend under water.
  air: number
  // Seconds of air they have left for the vacuum.
  supply: number
  // Stood up only for the order under way, and lies down again after it.
  rose: boolean
  running: boolean
  carrying: number | null
  // What they are about to do, once close enough.
  order: Use | null
  // Seconds before they look for their way again.
  repath: number
  // Seconds spent on the order once close enough.
  worked: number
  supplies: Required<Supplies>
  // What they find on a body, null when the mission leaves nothing for them.
  loot: Loot | null
  uniform: Uniform | null
  // Whether it was taken from a guard without a suit, and so fools nobody in the vacuum.
  suitlessUniform: boolean
  // From 0 to 1, how close an officer is to seeing through the uniform.
  exposure: number
  // Seconds during which their weapon still shows.
  armedFor: number
}

export const newSpecialist = (
  kind: SpecialistKind,
  start: Spot,
  supplies: Supplies = {},
  supply = VACUUM.supply,
  era: MissionJson['era'] = '1943',
): Specialist => ({
  ...bodyAt(start),
  kind,
  condition: 'up',
  waiting: true,
  health: HEALTH,
  downLeft: 0,
  crawling: false,
  wet: false,
  air: AIR.seconds,
  supply,
  rose: false,
  running: false,
  carrying: null,
  order: null,
  repath: 0,
  worked: 0,
  supplies: { ...suppliesOf(era), ...supplies },
  loot: lootOf(kind, supplies),
  uniform: null,
  suitlessUniform: false,
  exposure: 0,
  armedFor: 0,
})

export const lieBack = (who: Specialist): void => {
  if (who.rose && who.condition === 'up' && who.carrying === null) who.crawling = true
  who.rose = false
}

type Posture = Pick<Specialist, 'crawling' | 'wet'>

// Only a head shows above the water.
export const isLow = ({ crawling, wet }: Posture): boolean => crawling || wet

export const isUnderWater = ({ crawling, wet }: Posture): boolean => crawling && wet

// From how far they discover guards.
export const sightOf = ({ kind }: Pick<Specialist, 'kind'>): number => (kind === 'marksman' ? RIFLE.sight : TEAM_SIGHT)

export const waysOf = ({ kind, carrying }: Pick<Specialist, 'kind' | 'carrying'>): Ways => ({
  climbs: kind === 'infiltrator' && carrying === null,
  swims: kind === 'diver',
})

export const paceOf = ({ carrying, crawling, wet, running }: Posture & Pick<Specialist, 'carrying' | 'running'>): number => {
  if (carrying !== null) return CARRY_SPEED
  if (wet) return crawling ? SWIM_SPEED.under : SWIM_SPEED.surface
  return running ? RUN_SPEED : crawling ? CRAWL_SPEED : WALK_SPEED
}

export const eyeOf = (who: Specialist): Eye => ({ x: who.x, y: who.y, z: who.z + (isLow(who) ? EYES.crawling : EYES.standing) })

export const chestOf = ({ x, y, z }: Body, low: boolean): Eye => ({ x, y, z: z + (low ? CHEST.crawling : CHEST.standing) })

export const chestAt = ({ level, x, y }: Spot): Eye => ({ x, y, z: heightOf(level) + CHEST.standing })
