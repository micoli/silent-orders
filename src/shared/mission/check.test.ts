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

  it('refuses a link to a level that does not exist', () => {
    expect(missionProblems(planOf({ links: HOUSE.links }))).toEqual(['The top of ladder 1 is on level 1, which does not exist'])
  })
})

describe('parseMission', () => {
  it('refuses an unknown field', () => {
    expect(() => parseMission({ ...planOf(), vents: [] })).toThrow()
  })
})
