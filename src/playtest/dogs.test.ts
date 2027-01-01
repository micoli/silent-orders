import { describe, expect, it } from 'vitest'
import { missionOf } from '../shared/mission/mission.fixture'
import { dogIdOf } from './devices'
import { playThrough, replay, STEADY } from './player'
import type { Walkthrough } from './walkthrough'

const at = (x: number, y: number) => ({ level: 0, x, y })
const name = { fr: 'Butin', en: 'Loot' }

// The sentry looks south and never sees the documents; their dog, which sees over half a turn, always does.
const mission = missionOf(
  {
    era: '1943',
    team: [
      { specialist: 'handler', start: at(6, 3), supplies: { steaks: 1 } },
      { specialist: 'infiltrator', start: at(4, 3) },
    ],
    guards: [{ kind: 'sentry', patrol: [{ ...at(16, 10), facing: 90 }] }],
    dogs: [{ master: 0 }],
    objectives: [
      { kind: 'take', name, item: 'documents', at: at(24, 13) },
      { kind: 'take', name, item: 'steaks', optional: true, at: at(12, 3) },
    ],
    extraction: { level: 0, shape: { x: 2, y: 2, width: 5, height: 4 } },
  },
  { width: 32, height: 24 },
)

const take: Walkthrough = [{ who: 'infiltrator', take: 0 }]

describe('the simulated player with dogs', () => {
  it('cannot win while the dog is awake', () => {
    const { world, failure } = playThrough(mission, take, STEADY)
    expect(world.outcome).not.toBe('won')
    expect(failure).not.toBeNull()
  })

  it('puts the dog to sleep with a steak, takes more and wins unseen', () => {
    const walk: Walkthrough = [{ who: 'handler', steak: 0 }, { who: 'handler', take: 1 }, ...take]
    const { world, clicks, failure } = playThrough(mission, walk, STEADY)
    expect(failure).toBeNull()
    expect(world.alerts).toBe(0)
    expect(world.specialists[0]!.supplies.steaks).toBe(2)
    expect(replay(mission, clicks).outcome).toBe('won')
  })

  it('carries the sleeping dog away', () => {
    const walk: Walkthrough = [{ who: 'handler', steak: 0 }, { who: 'handler', hide: dogIdOf(mission, 0), at: [8, 6] }, ...take]
    const { world, failure } = playThrough(mission, walk, STEADY)
    expect(failure).toBeNull()
    expect(world.guards.at(-1)!.y).toBeLessThan(8)
  })

  it('gives up without a steak', () => {
    const empty = { ...mission, team: mission.team.map((each) => ({ ...each, supplies: { steaks: 0 } })) }
    expect(playThrough(empty, [{ who: 'handler', steak: 0 }], STEADY).failure?.reason).toBe('has no steak left')
  })
})

describe('the simulated player waiting for a dog to come out', () => {
  // The dog starts shut in a hut with its handler, where no steak can reach it, and comes out later.
  const kennel = missionOf(
    {
      era: '1943',
      team: [
        { specialist: 'handler', start: at(4, 3), supplies: { steaks: 1 } },
        { specialist: 'infiltrator', start: at(2, 3) },
      ],
      levels: [{ rooms: [{ name: 'hut', shape: { x: 22, y: 14, width: 8, height: 8 } }], doors: [{ from: [25, 22], to: [27, 22] }] }],
      guards: [
        { kind: 'patroller', patrol: [{ ...at(24, 16), wait: 25 }, { ...at(26, 27) }, { ...at(12, 12), wait: 40 }] },
        { kind: 'sentry', patrol: [{ ...at(29, 21), facing: 225 }] },
      ],
      dogs: [{ master: 0 }],
      objectives: [{ kind: 'take', name, item: 'documents', at: at(4, 10) }],
      extraction: { level: 0, shape: { x: 2, y: 2, width: 5, height: 4 } },
    },
    { width: 40, height: 32 },
  )

  it('waits for a place to throw the steak', () => {
    const { world, failure } = playThrough(kennel, [{ who: 'handler', steak: 0 }], STEADY)
    expect(failure?.reason).not.toBe('has nowhere to put the dog to sleep unseen')
    expect(world.guards.find(({ id }) => id === dogIdOf(kennel, 0))!.condition).not.toBe('up')
  }, 60_000)
})
