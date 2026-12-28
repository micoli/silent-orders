import { expect, it } from 'vitest'
import { CATALOG } from './catalog'
import { missionProblems } from './check'
import { planOf } from './mission.fixture'
import { VEHICLES } from './vehicles'

const at = (x: number, y: number, more = {}) => ({ level: 0, x, y, wait: 0, ...more })
const problems = (plan: object) => missionProblems(planOf(plan, { width: 30, height: 24 }))
const jeep = (patrol: object[], more = {}) => ({ vehicles: [{ model: 'jeep', patrol, crew: [{}], ...more }] })

it('accepts cameras, drones and vehicles that have room', () => {
  const watch = { cameras: [{ level: 0, x: 8, y: 8, facing: 0 }], drones: [{ patrol: [at(5, 5), at(20, 5)] }] }
  expect(problems({ era: '2020s', ...watch, ...jeep([at(5, 12), at(20, 12)]) })).toEqual([])
})

it('only accepts what existed', () => {
  expect(problems({ era: '1943', cameras: [{ level: 0, x: 8, y: 8, facing: 0 }] })).toEqual(['There are no cameras in 1943'])
  expect(problems({ drones: [{ patrol: [at(5, 5)] }] })).toEqual(['There are only drones in the 2020s and 2350'])
  expect(problems({ era: '1943', ...jeep([at(5, 12)], { model: 'pickup' }) })).toEqual(['Vehicle 1: there is no pickup in 1943'])
  expect(problems(jeep([at(5, 12)], { model: 'tractor' }))[0]).toMatch('Nobody patrols in a tractor')
})

it('seats everyone', () => {
  expect(problems(jeep([at(5, 12)], { crew: [{}, {}, {}, {}, {}] }))).toEqual(['Vehicle 1: a jeep has 4 seats for 5 people'])
})

it('keeps the way of vehicles clear, but lets drones over walls', () => {
  const levels = [{ walls: [{ from: [12, 8], to: [12, 16] }] }]
  expect(problems({ levels, ...jeep([at(5, 12), at(20, 12)]) })).toEqual([
    'Something is in the way of vehicle 1 after stop 1',
    'Something is in the way of vehicle 1 after stop 2',
  ])
  expect(problems({ levels, ...jeep([at(11, 12), at(5, 12)]) })[0]).toMatch('no room to turn at stop 1')
  expect(problems({ levels, era: '2020s', drones: [{ patrol: [at(5, 12), at(20, 12)] }] })).toEqual([])
})

it('hangs no camera inside a wall', () => {
  const levels = [{ walls: [{ from: [12, 8], to: [12, 16] }] }]
  expect(problems({ levels, cameras: [{ level: 0, x: 12, y: 12, facing: 0 }] })[0]).toMatch('inside a wall')
  expect(problems({ levels, cameras: [{ level: 0, x: 12.2, y: 12, facing: 0 }] })).toEqual([])
})

it('keeps drones out of the level above', () => {
  const levels = [{}, { floors: [{ x: 10, y: 8, width: 6, height: 6 }] }]
  expect(problems({ levels, era: '2020s', drones: [{ patrol: [at(5, 11), at(20, 11)] }] })).toContain('Drone 1 flies into the level above')
})

it('drives models of the catalogue, with every seat inside', () => {
  for (const [model, { seats }] of Object.entries(VEHICLES)) {
    const { width, depth } = CATALOG.get(model)!
    for (const { right, ahead } of seats) {
      expect(Math.abs(right), model).toBeLessThan(width / 2)
      expect(Math.abs(ahead), model).toBeLessThan(depth / 2)
    }
  }
})
