import type { SpecialistKind, Spot } from '../mission/schema'
import type { Eye } from '../space/sight'
import { type Body, bodyAt, heightOf } from './body'
import { CHEST, EYES, HEALTH } from './rules'

export type Ability = 'knife' | 'stun' | 'carry' | 'revive'

// What to do with hands once close enough. A target is the id of a guard, or the kind of a teammate to revive.
export type Order =
  { ability: 'knife' | 'stun' | 'carry'; guard: number; repath: number } | { ability: 'revive'; teammate: SpecialistKind; repath: number }

export interface Specialist extends Body {
  kind: SpecialistKind
  condition: 'up' | 'down' | 'dead'
  health: number
  // Seconds left to be revived.
  downLeft: number
  crawling: boolean
  running: boolean
  carrying: number | null
  order: Order | null
  // Seconds spent reviving the teammate of the order.
  worked: number
}

const HANDS: Partial<Record<SpecialistKind, Ability[]>> = { infiltrator: ['knife', 'stun', 'carry'] }

export const abilitiesOf = (kind: SpecialistKind): Ability[] => [...(HANDS[kind] ?? []), 'revive']

export const newSpecialist = (kind: SpecialistKind, start: Spot): Specialist => ({
  ...bodyAt(start),
  kind,
  condition: 'up',
  health: HEALTH,
  downLeft: 0,
  crawling: false,
  running: false,
  carrying: null,
  order: null,
  worked: 0,
})

export const eyeOf = ({ x, y, z, crawling }: Specialist): Eye => ({ x, y, z: z + (crawling ? EYES.crawling : EYES.standing) })

export const chestOf = ({ x, y, z }: Body, low: boolean): Eye => ({ x, y, z: z + (low ? CHEST.crawling : CHEST.standing) })

export const chestAt = ({ level, x, y }: Spot): Eye => ({ x, y, z: heightOf(level) + CHEST.standing })
