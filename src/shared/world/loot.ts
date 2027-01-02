import type { SpecialistKind, Supplies } from '../mission/schema'
import { LOOT } from './rules'

export interface Loot {
  supply: keyof typeof LOOT
  count: number
}

const FAVOURITE: Partial<Record<SpecialistKind, Loot['supply']>> = {
  infiltrator: 'medkits',
  sapper: 'grenades',
  marksman: 'cartridges',
  handler: 'medkits',
}

// What a specialist finds on a body. A mission that gives none of a supply does not let it be found either.
export const lootOf = (kind: SpecialistKind, given: Supplies = {}): Loot | null => {
  const supply = [FAVOURITE[kind] ?? 'bullets', 'bullets' as const].find((each) => given[each] !== 0)
  return supply ? { supply, count: LOOT[supply] } : null
}
