import { describe, expect, it } from 'vitest'
import { announcedBy } from './events'
import { World } from './world'
import { at, run, worldOf } from './world.fixture'

const deadline = {
  trigger: { kind: 'time', seconds: 1 },
  warning: 5,
  message: { fr: 'Vite', en: 'Hurry' },
  effects: [{ kind: 'deadline', objective: 0 }],
}
const reach = (x: number) => ({
  kind: 'reach',
  name: { fr: 'Y aller', en: 'Get there' },
  level: 0,
  shape: { x, y: 2, width: 2, height: 2 },
})
const plan = (x: number) => ({
  team: [
    { specialist: 'spy' as const, start: at(3, 3) },
    { specialist: 'sapper' as const, start: at(3, 5) },
  ],
  objectives: [reach(x)],
  events: [deadline],
})

describe('a deadline', () => {
  it('counts down and loses the mission when missed', () => {
    const world = worldOf(plan(20))
    run(world, 3)
    expect(announcedBy(world)).toHaveLength(1)
    run(world, 5)
    expect(world.outcome).toBe('lost')
  })

  it('stops counting once its objective is done', () => {
    const world = worldOf(plan(2))
    run(world, 8)
    expect(announcedBy(world)).toEqual([])
    expect(world.outcome).toBe('playing')
  })

  it('starts counting in a save made before it was added', () => {
    const world = worldOf(plan(20))
    run(world, 3)
    const restored = World.restore(world.mission, { ...world.save(), events: [] })
    run(restored, 1)
    expect(announcedBy(restored)).toHaveLength(1)
  })
})
