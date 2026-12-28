import { describe, expect, it } from 'vitest'
import { missionProblems } from '../mission/check'
import { planOf } from '../mission/mission.fixture'
import { ERAS, type SPECIALISTS } from '../mission/schema'
import { type Ability, abilitiesOf, type Target } from './commands'
import { at, sentry, worldOf } from './world.fixture'

const IN_2350 = { era: '2350', faction: 'tharsis' }
const OLDER = ERAS.filter((era) => era !== '2350')

const team = [
  { specialist: 'marksman', start: at(2, 5) },
  { specialist: 'sapper', start: at(2, 7) },
  { specialist: 'spy', start: at(2, 9) },
  { specialist: 'technician', start: at(5, 12) },
]

const LOST: [Ability, (typeof SPECIALISTS)[number], Target][] = [
  ['snipe', 'marksman', { guard: 0 }],
  ['grenade', 'sapper', { at: at(8, 7) }],
  ['stone', 'spy', { at: at(8, 9) }],
  ['disable', 'technician', { alarm: 0 }],
]

const fieldOf = (plan: object) => worldOf({ team, guards: [sentry(15, 5, 0)], alarms: [at(6, 12)], ...plan })

describe('a mission of 2350', () => {
  it('passes the check and loads in a world', () => {
    expect(missionProblems(planOf(IN_2350))).toEqual([])
    expect(worldOf(IN_2350).mission.era).toBe('2350')
  })

  it('has drones', () => {
    const drones = [{ patrol: [at(5, 5)] }]
    expect(missionProblems(planOf({ ...IN_2350, drones }))).toEqual([])
  })

  it('needs a faction, which the other eras do not have', () => {
    expect(missionProblems(planOf({ era: '2350' }))).toEqual(['A mission of 2350 needs a faction'])
    for (const era of OLDER) {
      expect(missionProblems(planOf({ era, faction: 'alliance' }))).toEqual(['Only a mission of 2350 has a faction'])
    }
  })
})

describe.each(LOST)('%s', (ability, kind, target) => {
  const command = { do: ability, target }

  it('is refused in 2350, as an order and in a plan', () => {
    const world = fieldOf(IN_2350)
    expect(abilitiesOf(kind, '2350')).not.toContain(ability)
    expect(world.can(kind, ability)).toBe(false)
    expect(world.targetsFor(kind, ability)).toEqual([])
    expect(world.order(kind, command)).toBe(false)
    expect(world.canPlan(kind, ability, null)).toBe(false)
    expect(world.prepare(kind, command)).toBe(false)
  })

  it.each(OLDER)('is still accepted in %s', (era) => {
    expect(abilitiesOf(kind, era)).toContain(ability)
    expect(fieldOf({ era }).order(kind, command)).toBe(true)
    expect(fieldOf({ era }).prepare(kind, command)).toBe(true)
  })
})
