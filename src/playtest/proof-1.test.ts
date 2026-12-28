import { expect, it } from 'vitest'
import { isTraining, MISSIONS } from '../shared/mission/missions'
import { proveMissions } from './proof'

it('ranks the missions one after the other, from 1, after the training grounds', () => {
  const ranked = MISSIONS.filter((mission) => !isTraining(mission))
  expect(ranked.map(({ rank }) => rank)).toEqual(ranked.map((_, i) => i + 1))
  expect(MISSIONS.filter(isTraining).map(({ id }) => id)).toEqual(['training-yard', 'practice-quarry'])
})

proveMissions(0)
