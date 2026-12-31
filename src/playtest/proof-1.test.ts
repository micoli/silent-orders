import { expect, it } from 'vitest'
import { isTraining, MISSIONS } from '../shared/mission/missions'
import { rankOf } from '../shared/mission/ranking'
import ranking from '../shared/mission/ranking.json'
import { proveMissions } from './proof'

it('lists every mission once in the ranking', () => {
  const listed = [...ranking.trainings, ...ranking.ranked]
  expect(listed.toSorted()).toEqual(MISSIONS.map(({ id }) => id).toSorted())
})

it('ranks the missions one after the other, from 1, after the training grounds', () => {
  const ranked = MISSIONS.filter((mission) => !isTraining(mission))
  expect(ranked.map(({ id }) => rankOf(id))).toEqual(ranked.map((_, i) => i + 1))
  expect(MISSIONS.filter(isTraining).map(({ id }) => id)).toEqual(['training-yard', 'practice-quarry'])
})

proveMissions(0)
