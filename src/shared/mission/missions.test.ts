import { expect, it } from 'vitest'
import { MISSIONS, numberInEra, TRAINING_YARD } from './missions'
import { ERAS } from './schema'

it.each(ERAS)('numbers the missions of %s one after the other', (era) => {
  const numbered = MISSIONS.filter((mission) => mission.era === era && mission !== TRAINING_YARD)
  expect(numbered.map(numberInEra)).toEqual(numbered.map((_, i) => i + 1))
})

it('gives no number to the training yard', () => {
  expect(numberInEra(TRAINING_YARD)).toBe(0)
})
