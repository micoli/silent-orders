import { describe, expect, it } from 'vitest'
import { missionOf } from '../shared/mission/mission.fixture'
import { World } from '../shared/world/world'
import { Forecast } from './forecast'
import { playThrough, replay, STEADY } from './player'

const at = (x: number, y: number) => ({ level: 0, x, y })
const name = { fr: 'Hutte', en: 'Hut' }
const message = { fr: 'Ils arrivent', en: 'They are coming' }
const SIZE = { width: 40, height: 30 }

// The officer stands far off, looking away, until relieved to the hut.
const mission = missionOf(
  {
    era: '1943',
    team: [
      { specialist: 'sapper', start: at(4, 14) },
      { specialist: 'spy', start: at(4, 26) },
    ],
    guards: [{ kind: 'officer', patrol: [{ ...at(36, 4), facing: 0 }] }],
    objectives: [{ kind: 'destroy', name, target: { ...at(14, 14), model: 'crate', turn: 0 } }],
    events: [
      {
        trigger: { kind: 'time', seconds: 40 },
        warning: 0,
        message,
        effects: [{ kind: 'relief', guard: 0, patrol: [{ ...at(20, 14), facing: 0 }] }],
      },
      {
        trigger: { kind: 'guard', guard: 0, level: 0, shape: { x: 17, y: 11, width: 6, height: 6 } },
        warning: 20,
        message,
        effects: [{ kind: 'fuse', objective: 0 }],
      },
    ],
    extraction: { level: 0, shape: { x: 2, y: 24, width: 5, height: 4 } },
  },
  SIZE,
)

describe('the simulated player with a timed charge', () => {
  it('lays the charge, stands clear and wins once the officer has come', () => {
    const { world, clicks, failure } = playThrough(mission, [{ who: 'sapper', charge: 0 }], STEADY)
    expect(failure).toBeNull()
    expect(world.done[0]).toBe(true)
    expect(replay(mission, clicks).outcome).toBe('won')
  })

  it('forecasts again once the charge is armed', () => {
    const world = new World(mission)
    world.charges.push({ ...at(14, 14), objective: 0, left: 1, timed: true })
    const forecast = new Forecast(mission, world, STEADY.caution)
    expect(forecast.holds(world)).toBe(true)
    delete world.charges[0]!.timed
    expect(forecast.holds(world)).toBe(false)
  })
})
