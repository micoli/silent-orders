import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { FACTIONS, SPECIALISTS } from '../shared/mission/schema'
import { DATED, inEra, isDrawnIn } from './eras'
import { modelOf } from './figure'

const drawn = (model: string) => existsSync(new URL(`../../public/models/${model}.glb`, import.meta.url))

it('has its own drawing of everything dated, and of the guards, for 2350', () => {
  for (const model of [...DATED, ...SPECIALISTS].filter((model) => isDrawnIn(model, '2350'))) {
    expect(inEra(model, '2350')).toBe(`${model}-2350`)
    expect(drawn(`${model}-2350`), model).toBe(true)
  }
  for (const faction of FACTIONS) {
    for (const kind of ['sentry', 'patroller', 'officer'] as const) {
      for (const suited of [false, true]) {
        const model = modelOf(kind, '2350', faction, suited)
        expect(drawn(model), model).toBe(true)
      }
    }
  }
})

it('tells apart the factions, the ranks and who wears a suit', () => {
  const looks = FACTIONS.flatMap((faction) =>
    (['patroller', 'officer'] as const).flatMap((kind) => [false, true].map((suited) => modelOf(kind, '2350', faction, suited))),
  )
  expect(new Set(looks).size).toBe(8)
  expect(modelOf('patroller', '2350')).toBe('guard-alliance-2350')
})

it('draws the other eras as before, whatever the faction and the suit', () => {
  for (const era of ['1943', 'cold-war', '2020s'] as const) {
    for (const faction of FACTIONS) {
      expect(modelOf('sentry', era, faction, true)).toBe(`guard-${era}`)
      expect(modelOf('officer', era, faction, true)).toBe(`officer-${era}`)
      expect(modelOf('spy', era, faction, true)).toBe(era === '1943' ? 'spy' : `spy-${era}`)
    }
  }
  expect(inEra('crate', '2350')).toBe('crate')
})
