import { describe, expect, it } from 'vitest'
import { missionOf, planOf } from '../shared/mission/mission.fixture'
import { watchersOf } from '../shared/mission/watch'
import { World } from '../shared/world/world'
import { diagnose, explain } from './diagnosis'
import { Forecast } from './forecast'
import { weaknessesOf } from './review'
import { routesOf } from './routes'
import type { Walkthrough } from './walkthrough'

const film = { kind: 'take', name: { fr: 'Film', en: 'Film' }, item: 'film', at: { level: 0, x: 13, y: 2 } }
const sentry = (x: number, y: number, facing: number, followers = 0) => ({
  kind: 'sentry',
  followers,
  patrol: [{ level: 0, x, y, facing }],
})
const steps: Walkthrough = [{ who: 'infiltrator', take: 0 }]
const failure = { reason: 'sees no way', step: 0, who: 'infiltrator' as const, at: { level: 0, x: 2, y: 2 } }

describe('the diagnosis of a lost game', () => {
  it('names the guard who never looks away from the goal', () => {
    const found = diagnose(missionOf({ objectives: [film], guards: [sentry(2, 11, 180), sentry(10, 2, 0)] }), steps, failure)
    expect(found.opening).toBe(0)
    expect(found.watchers).toEqual([{ watch: 'guard 1', share: 1 }])
    expect(found.barrages[0]!.watchers[0]!.watch).toBe('guard 1')
    expect(explain(found).join('\n')).toContain('guard 1 (100%)')
  })
  it('finds nothing in the way when nobody watches', () => {
    const found = diagnose(missionOf({ objectives: [film] }), steps, failure)
    expect(found).toMatchObject({ exposure: 0, barrages: [], watchers: [] })
  })
  it('tells when no way leads there', () => {
    const walls = [{ from: [8, 0], to: [8, 12] }]
    const found = diagnose(missionOf({ objectives: [film], levels: [{ walls }] }), steps, failure)
    expect(found.left).toBeNull()
    expect(explain(found)[1]).toContain('no way leads')
  })
  it('explains a game lost when leaving', () => {
    expect(explain(diagnose(missionOf(), [], failure))[0]).toContain('the extraction')
  })
})

it('foresees how far cameras, drones and passengers see', () => {
  const at = (x: number, y: number, facing: number) => ({ level: 0, x, y, facing })
  const mission = missionOf({
    era: '2020s',
    cameras: [{ ...at(13, 8, 270), sweep: 0 }],
    drones: [{ patrol: [at(13, 6.5, 270)] }],
    vehicles: [{ model: 'jeep', patrol: [at(8, 8, 0)], crew: [{}, { facing: -50 }] }],
  })
  const forecast = new Forecast(mission, new World(mission), 1)
  const names = watchersOf(mission)
  const watching = (crawling: boolean) =>
    [...forecast.watchersAt({ level: 0, x: 13, y: 2 }, { crawling, uniform: null }).keys()].map((id) => `${id} ${names[id]}`)
  expect(watching(false).sort()).toEqual(['1 vehicle 0', '2 camera 0', '3 drone 0'])
  expect(watching(true)).toEqual(['3 drone 0'])
})

it('goes through a fence once it is cut', () => {
  const mission = missionOf({
    team: [
      { specialist: 'sapper', start: { level: 0, x: 2, y: 2 } },
      { specialist: 'spy', start: { level: 0, x: 2, y: 4 } },
    ],
    levels: [{ fences: [{ from: [8, 0], to: [8, 12] }] }],
  })
  const [cutting, leaving] = routesOf(mission, [{ who: 'sapper', cut: [8, 6] }])
  expect(cutting!.spots.length).toBeGreaterThan(0)
  expect(leaving!.spots.at(-1)!.x).toBeGreaterThan(8)
})

it('tells the weaknesses of a mission', () => {
  const rooms = [{ name: 'vault', shape: { x: 5, y: 7, width: 4, height: 4 } }]
  const weaknesses = weaknessesOf(planOf({ objectives: [film], levels: [{ rooms }], guards: [sentry(1, 11, 90)] }), steps)
  expect(weaknesses).toEqual([
    'nobody can enter the room vault',
    expect.stringContaining('nobody watches the direct way of step 0'),
    'these watch no direct way: guard 0',
  ])
})
