import { describe, expect, it } from 'vitest'
import { missionProblems } from '../mission/check'
import { planOf } from '../mission/mission.fixture'
import { announcedBy } from './events'
import { at, run, sentry, worldOf } from './world.fixture'

const team = [
  { specialist: 'sapper', start: at(9, 10) },
  { specialist: 'spy', start: at(2, 22) },
]
const objectives = [{ kind: 'destroy', name: { fr: 'Hutte', en: 'Hut' }, target: at(10, 10, { model: 'crate', turn: 0 }) }]
const officer = sentry(20, 4, 0, 'officer')
const arrival = { kind: 'guard', guard: 0, level: 0, shape: { x: 18, y: 2, width: 4, height: 4 } }
const events = (trigger: object) => [
  { trigger, warning: 20, message: { fr: 'Ils entrent', en: 'They are in' }, effects: [{ kind: 'fuse', objective: 0 }] },
]
const plan = (trigger: object = { kind: 'time', seconds: 60 }) => ({ team, objectives, guards: [officer], events: events(trigger) })

const lay = (world: ReturnType<typeof worldOf>) => {
  expect(world.order('sapper', { do: 'charge', target: { objective: 0 } })).toBe(true)
  run(world, 10, () => world.charges.length > 0)
  world.walkTo('sapper', at(2, 10))
}

describe('a timed charge', () => {
  it('is not laid before what it is made of is taken', () => {
    const bomb = { kind: 'take', name: { fr: 'Bombe', en: 'Bomb' }, item: 'briefcase', at: at(9, 11) }
    const json = { ...plan(), objectives: [{ ...objectives[0]!, needs: 1 }, bomb] }
    const world = worldOf(json)
    expect(world.order('sapper', { do: 'charge', target: { objective: 0 } })).toBe(false)
    expect(world.order('sapper', { do: 'take', target: { objective: 1 } })).toBe(true)
    run(world, 10, () => !!world.done[1])
    expect(world.order('sapper', { do: 'charge', target: { objective: 0 } })).toBe(true)
  })

  it('waits for the officer, then blows after the warning', () => {
    const world = worldOf(plan())
    lay(world)
    run(world, 30)
    expect(world.done[0]).toBe(false)
    expect(world.order('sapper', { do: 'detonate', target: { objective: 0 } })).toBe(false)
    run(world, 40, () => announcedBy(world).length > 0)
    run(world, 19)
    expect(world.done[0]).toBe(false)
    run(world, 2)
    expect(world.done[0]).toBe(true)
    expect(world.outcome).toBe('playing')
  })

  it('is armed by a guard walking into a zone', () => {
    const world = worldOf(plan(arrival))
    run(world, 1)
    expect(announcedBy(world)).toHaveLength(1)
  })

  it('loses the mission when not laid as they come in', () => {
    const world = worldOf(plan(arrival))
    run(world, 1)
    expect(world.outcome).toBe('lost')
  })
})

describe('an officer awaited by a fuse', () => {
  it.each(['stunned', 'dead'] as const)('cancels the meeting once %s on the way', (condition) => {
    const world = worldOf(plan({ ...arrival, shape: { x: 2, y: 2, width: 4, height: 4 } }))
    run(world, 1)
    expect(world.outcome).toBe('playing')
    Object.assign(world.guards[0]!, { condition, wakesIn: 60 })
    run(world, 1)
    expect(world.outcome).toBe('lost')
  })

  it('no longer matters once the charge is armed', () => {
    const world = worldOf(plan(arrival))
    world.charges.push({ ...at(10, 10), objective: 0, left: 1, timed: true })
    run(world, 1)
    world.guards[0]!.condition = 'dead'
    run(world, 1)
    expect(world.outcome).toBe('playing')
  })
})

describe('the checks of a fuse', () => {
  it('refuses a missing guard', () => {
    const json = planOf({ team, objectives, guards: [officer], events: events({ ...arrival, guard: 3 }) }, { width: 30, height: 24 })
    expect(missionProblems(json)).toEqual(['An event watches guard 3, who does not exist'])
  })

  it('refuses an objective with a detonator', () => {
    const held = [{ ...objectives[0], detonator: true }]
    const json = planOf({ team, objectives: held, events: events({ kind: 'time', seconds: 1 }) }, { width: 30, height: 24 })
    expect(missionProblems(json)).toContain('A fuse needs objective 1 to be destroyed, without a detonator')
  })
})
