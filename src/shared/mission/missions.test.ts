import { expect, it } from 'vitest'
import { isTraining, MISSIONS, numberInEra, PLAYABLE_ERAS, TRAINING_YARD } from './missions'
import { ERAS } from './schema'

it.each(ERAS)('numbers the missions of %s one after the other', (era) => {
  const numbered = MISSIONS.filter((mission) => mission.era === era && !isTraining(mission))
  expect(numbered.map(numberInEra)).toEqual(numbered.map((_, i) => i + 1))
})

it.each(MISSIONS)('encloses a context of two to four paragraphs in $id', ({ context }) => {
  const [fr, en] = [context?.fr, context?.en].map((text) => text?.split('\n\n').length)
  expect(fr).toBeGreaterThanOrEqual(2)
  expect(fr).toBeLessThanOrEqual(4)
  expect(en).toBe(fr)
})

const INVENTED = ['2020s', '2350']

it.each(MISSIONS.filter((mission) => !INVENTED.includes(mission.era) && !isTraining(mission)))(
  'refers to real history in $id',
  ({ references }) => {
    expect(references?.length).toBeGreaterThanOrEqual(1)
  },
)

it('offers only the eras that have a mission', () => {
  expect(PLAYABLE_ERAS).toEqual(['1943', 'cold-war', '2020s', '2350'])
})

it.each(MISSIONS.filter(isTraining))('gives no number to the training ground $id', (mission) => {
  expect(numberInEra(mission)).toBe(0)
})

it('proposes the training yard before any other mission', () => {
  expect(MISSIONS[0]).toBe(TRAINING_YARD)
})

it('lists the training ground of 2350 first in its era', () => {
  expect(MISSIONS.find(({ era }) => era === '2350')?.id).toBe('practice-quarry')
})
