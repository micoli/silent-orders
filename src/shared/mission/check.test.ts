import { describe, expect, it } from 'vitest'
import { missionProblems, parseMission } from './check'
import { HOUSE, planOf } from './mission.fixture'
import { TRAINING_YARD } from './missions'

describe('missionProblems', () => {
  it('accepts the training yard and the house', () => {
    expect(missionProblems(TRAINING_YARD)).toEqual([])
    expect(missionProblems(planOf(HOUSE))).toEqual([])
  })

  it('refuses a polygon that crosses itself', () => {
    const shape = { points: [[2, 2], [6, 6], [6, 2], [2, 6]] } // biome-ignore format: reads as a plan
    expect(missionProblems(planOf({ levels: [{ rooms: [{ name: 'knot', shape }] }] }))).toEqual(['Room knot of level 0 crosses itself'])
  })

  it('refuses a door away from any wall, and one too narrow', () => {
    const levels = [
      {
        rooms: [{ name: 'hall', shape: { x: 6, y: 3, width: 6, height: 6 } }],
        doors: [
          { from: [2, 9], to: [3, 9] },
          { from: [8, 9], to: [8.5, 9] },
        ],
      },
    ]
    expect(missionProblems(planOf({ levels }))).toEqual([
      'The door at 2, 9 of level 0 runs along no wall or fence',
      'The door at 8, 9 of level 0 is narrower than a cell',
    ])
  })

  it('refuses a start inside furniture and an extraction walled in', () => {
    const crate = { model: 'crate', shape: { x: 1.5, y: 1.5, width: 1, height: 1 }, height: 0.8 }
    expect(missionProblems(planOf({ levels: [{ furniture: [crate] }] }))).toEqual(['The infiltrator does not fit at their start'])
    const vault = { name: 'vault', shape: { x: 11, y: 7, width: 5, height: 5 } }
    expect(missionProblems(planOf({ levels: [{ rooms: [vault] }] }))).toEqual([
      'The infiltrator cannot reach the extraction',
      'The spy cannot reach the extraction',
    ])
  })

  it('refuses a patrol through a fence, a blocked alarm and too many guards', () => {
    const at = (x: number, y: number) => ({ level: 0, x, y })
    const levels = [{ fences: [{ from: [8, 0], to: [8, 12] }] }]
    const extraction = { level: 0, shape: { x: 2, y: 8, width: 3, height: 3 } }
    const guards = [{ kind: 'patroller', patrol: [at(5, 5), at(11, 5)] }]
    expect(missionProblems(planOf({ levels, extraction, guards, alarms: [at(8, 5)] }))).toEqual([
      'Guard 1 cannot walk from stop 1 to stop 2',
      'Guard 1 cannot walk from stop 2 to stop 1',
      'Alarm 1 is blocked',
    ])
    const crowd = Array.from({ length: 7 }, () => ({ kind: 'patroller', followers: 3, patrol: [at(5, 5)] }))
    expect(missionProblems(planOf({ guards: crowd }))).toEqual(['28 guards with the reinforcements, for at most 25'])
  })

  it('refuses a link to a level that does not exist', () => {
    expect(missionProblems(planOf({ links: HOUSE.links }))).toEqual(['The top of ladder 1 is on level 1, which does not exist'])
  })
})

describe('parseMission', () => {
  it('refuses an unknown field', () => {
    expect(() => parseMission({ ...planOf(), vents: [] })).toThrow()
  })
})
