import * as Sentry from '@sentry/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { MissionGame } from '../net/missionGame'
import { TRAINING_YARD } from '../shared/mission/missions'

vi.mock('@sentry/react', () => ({ metrics: { count: vi.fn() } }))

const attributes = { mission_name: TRAINING_YARD.name.en, mission_index: TRAINING_YARD.rank }

const started = () => {
  const game = new MissionGame()
  game.add('alice', 'Alice', { name: 'Alice', token: 'alice', handheld: false })
  game.claimHost('alice')
  game.act('alice', { do: 'choose', mission: TRAINING_YARD.id })
  game.act('alice', { do: 'start' })
  return game
}

beforeEach(() => void vi.mocked(Sentry.metrics.count).mockClear())

it('counts a shared mission each time it starts', () => {
  const game = started()
  expect(Sentry.metrics.count).toHaveBeenCalledExactlyOnceWith('mission.started', 1, { attributes })
  game.act('alice', { do: 'start' })
  expect(Sentry.metrics.count).toHaveBeenCalledTimes(2)
})

it('counts a shared mission won only once, even by the next host', () => {
  const save = started().save()
  vi.mocked(Sentry.metrics.count).mockClear()
  const game = MissionGame.restore(save)
  const { world } = game as unknown as { world: { outcome: string; step: () => void } }
  vi.spyOn(world, 'step').mockImplementation(() => void (world.outcome = 'won'))
  game.step(1)
  expect(Sentry.metrics.count).toHaveBeenCalledExactlyOnceWith('mission.won', 1, { attributes })
  MissionGame.restore(game.save()).step(1)
  expect(Sentry.metrics.count).toHaveBeenCalledTimes(1)
})
