import { describe, expect, it } from 'vitest'
import { at } from '../world/world.fixture'
import { missionProblems } from './check'
import { planOf } from './mission.fixture'
import { ERAS } from './schema'

const AIRLESS = { era: '2350', faction: 'tharsis', airless: true }

const post = { name: 'post', shape: { x: 8, y: 2, width: 6, height: 6 } }
const airlock = { kind: 'airlock', from: at(7, 5), to: at(9, 5) }
const problems = (plan: object) => missionProblems(planOf({ ...AIRLESS, levels: [{ rooms: [post] }], links: [airlock], ...plan }))

describe('the check of an airless mission', () => {
  it('accepts a room behind an airlock, with a station', () => {
    expect(problems({ airStations: [at(3, 8)], air: 90 })).toEqual([])
  })

  it('keeps an airlock on one level, and other links on two', () => {
    const levels = [{ rooms: [post] }, { floors: [{ x: 8, y: 2, width: 6, height: 6 }] }]
    const up = { ...airlock, to: { level: 1, x: 9, y: 5 } }
    const flat = { kind: 'ladder', from: at(9, 4), to: at(11, 4) }
    expect(problems({ levels, links: [up, flat] })).toEqual([
      'Link 1 (airlock) must stay on one level',
      'Link 2 (ladder) must go up by one level',
    ])
  })

  it('refuses an airlock which separates no air', () => {
    const inside = { ...airlock, from: at(10, 5), to: at(12, 5) }
    const outside = { ...airlock, from: at(3, 8), to: at(5, 8) }
    expect(problems({ links: [airlock, inside, outside] })).toEqual([
      'The airlock at 10, 5 of level 0 must join a compartment to the vacuum or to another one',
      'The airlock at 3, 8 of level 0 must join a compartment to the vacuum or to another one',
    ])
  })

  it('refuses a door or a ladder from a room to the vacuum', () => {
    const levels = [{ rooms: [post], doors: [{ from: [10, 8], to: [11.5, 8] }] }, { floors: [post.shape] }]
    const ladder = { kind: 'ladder', from: at(12, 5), to: { level: 1, x: 12, y: 6 } }
    expect(problems({ levels, links: [airlock, ladder] })).toEqual([
      'The door at 10, 8 of level 0 opens a room onto the vacuum: it takes an airlock',
      'The ladder at 12, 5 of level 0 opens a room onto the vacuum: it takes an airlock',
    ])
  })

  it('accepts such a door where there is air everywhere', () => {
    const levels = [{ rooms: [post], doors: [{ from: [10, 8], to: [11.5, 8] }] }]
    expect(problems({ airless: false, levels, links: [] })).toEqual([])
  })

  it('refuses a station blocked or out of reach', () => {
    const crate = { model: 'crate', x: 3, y: 8 }
    expect(problems({ levels: [{ rooms: [post], furniture: [crate] }], airStations: [at(3, 8)] })).toEqual(['Air station 1 is blocked'])
    expect(problems({ links: [], airStations: [at(11, 5)] })).toEqual(['Nobody can reach air station 1'])
  })

  it.each(ERAS.filter((era) => era !== '2350'))('refuses what belongs to 2350 in %s', (era) => {
    const plan = { era, faction: undefined, air: 30, airStations: [at(3, 8)] }
    expect(problems(plan)).toEqual([
      'Only a mission of 2350 can be airless',
      'Only a mission of 2350 has an air supply',
      'Only a mission of 2350 has air stations',
      'Only a mission of 2350 has airlocks',
    ])
  })
})
