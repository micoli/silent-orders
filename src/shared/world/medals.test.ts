import { expect, it } from 'vitest'
import { medalsOf } from './medals'

it('rewards speed, discretion and mercy, each on its own', () => {
  const won = { outcome: 'won', played: 100, alerts: 0, killed: 0 } as const
  expect(medalsOf(won, 100)).toEqual(['fast', 'ghost', 'bloodless'])
  expect(medalsOf({ ...won, played: 101 }, 100)).toEqual(['ghost', 'bloodless'])
  expect(medalsOf({ ...won, alerts: 1, killed: 2 }, 100)).toEqual(['fast'])
  expect(medalsOf({ ...won, outcome: 'lost' }, 100)).toEqual([])
})
