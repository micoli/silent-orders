import type { SpecialistKind, Spot, Supplies } from '../mission/schema'
import type { Eye } from '../space/sight'
import { type Body, bodyAt, heightOf } from './body'
import type { Use } from './commands'
import { CHEST, EYES, HEALTH, SUPPLIES } from './rules'

export type Uniform = 'guard' | 'officer'

export interface Specialist extends Body {
  kind: SpecialistKind
  condition: 'up' | 'down' | 'dead'
  // Not yet given an order: no guard notices them, so that the map can be studied first.
  waiting: boolean
  health: number
  // Seconds left to be revived.
  downLeft: number
  crawling: boolean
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
  uniform: Uniform | null
  // From 0 to 1, how close an officer is to seeing through the uniform.
  exposure: number
  // Seconds during which their weapon still shows.
  armedFor: number
}

export const newSpecialist = (kind: SpecialistKind, start: Spot, supplies: Supplies = {}): Specialist => ({
  ...bodyAt(start),
  kind,
  condition: 'up',
  waiting: true,
  health: HEALTH,
  downLeft: 0,
  crawling: false,
  rose: false,
  running: false,
  carrying: null,
  order: null,
  repath: 0,
  worked: 0,
  supplies: { ...SUPPLIES, ...supplies },
  uniform: null,
  exposure: 0,
  armedFor: 0,
})

export const lieBack = (who: Specialist): void => {
  if (who.rose && who.condition === 'up' && who.carrying === null) who.crawling = true
  who.rose = false
}

export const eyeOf = ({ x, y, z, crawling }: Specialist): Eye => ({ x, y, z: z + (crawling ? EYES.crawling : EYES.standing) })

export const chestOf = ({ x, y, z }: Body, low: boolean): Eye => ({ x, y, z: z + (low ? CHEST.crawling : CHEST.standing) })

export const chestAt = ({ level, x, y }: Spot): Eye => ({ x, y, z: heightOf(level) + CHEST.standing })
