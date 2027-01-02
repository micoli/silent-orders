import { describe, expect, it } from 'vitest'
import { compile } from '../mission/compile'
import { missionById } from '../mission/missions'
import { TICK_SECONDS } from './rules'
import { World } from './world'

const officerSeen = (timed: boolean) => {
  const world = new World(compile(missionById('valkyrie')!))
  const officer = world.guards.find(({ id }) => id === 20)!
  world.charges.push({ level: 0, x: officer.x, y: officer.y + 2, objective: 3, ...(timed && { timed }), left: 20 })
  world.step(TICK_SECONDS)
  return !!world.sightings.get(officer.id)?.visible
}

const raisesAlarm = () => {
  const world = new World(compile(missionById('valkyrie')!))
  const officer = world.guards.find(({ id }) => id === 20)!
  world.charges.push({ level: 0, x: officer.x, y: officer.y, objective: 3, left: TICK_SECONDS })
  world.step(TICK_SECONDS)
  return { dead: officer.condition === 'dead', found: officer.found }
}

describe('fused charge', () => {
  it('leaves no body to report', () => {
    expect(raisesAlarm()).toEqual({ dead: true, found: true })
  })

  it('shows who stands by it once armed', () => {
    expect(officerSeen(false)).toBe(true)
  })

  it('shows nobody while it waits', () => {
    expect(officerSeen(true)).toBe(false)
  })
})
