import { expect, it } from 'vitest'
import { MISSIONS } from '../shared/mission/missions'
import { proveMissions } from './proof'

it('ranks the missions one after the other', () => {
  expect(MISSIONS.map(({ rank }) => rank)).toEqual(MISSIONS.map((_, i) => i))
})

proveMissions(0)
