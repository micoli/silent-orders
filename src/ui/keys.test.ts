import { describe, expect, it } from 'vitest'
import { ERAS, SPECIALISTS } from '../shared/mission/schema'
import { abilitiesOf } from '../shared/world/commands'
import { ABILITY_KEYS } from './keys'

// Two abilities of a specialist share a key on purpose, the first of them coming first.
const SHARED = ['n', 'x']

describe('keys', () => {
  it.each([
    ['railgun', 'snipe'],
    ['pulse', 'grenade'],
    ['hologram', 'stone'],
    ['hack', 'disable'],
  ] as const)('give %s the key of %s', (ability, old) => {
    expect(ABILITY_KEYS[ability]).toBe(ABILITY_KEYS[old])
  })

  it('stand for one ability of a specialist in each era', () => {
    for (const era of ERAS) {
      for (const kind of SPECIALISTS) {
        const keys = abilitiesOf(kind, era)
          .map((ability) => ABILITY_KEYS[ability])
          .filter((key) => !SHARED.includes(key))
        expect(new Set(keys).size).toBe(keys.length)
      }
    }
  })
})
