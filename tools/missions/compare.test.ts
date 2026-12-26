import { describe, expect, it } from 'vitest'
import { planOf } from '../../src/shared/mission/mission.fixture'
import { planLikeness, repetitionsOf } from './compare'

const room = (x: number, y: number) => [{ rooms: [{ name: 'hall', shape: { x, y, width: 6, height: 4 } }] }]
const taking = { objectives: [{ kind: 'take', name: { fr: 'a', en: 'a' }, item: 'film', at: { level: 0, x: 8, y: 2 } }] }
const named = (id: string, plan = {}) => planOf({ id, name: { fr: id, en: id }, ...plan })

describe('the likeness of two plans', () => {
  it('is whole for a plan turned over', () => {
    expect(planLikeness(planOf({ levels: room(2, 2) }), planOf({ levels: room(8, 6) }))).toBe(1)
  })
  it('is none for buildings that share no place', () => {
    expect(planLikeness(planOf({ levels: room(0, 0) }), planOf({ levels: room(5, 4) }))).toBeLessThan(0.2)
  })
})

describe('the repetitions of a mission', () => {
  it('leave out the mission itself', () => {
    const mission = named('one', { levels: room(1, 1) })
    expect(repetitionsOf(mission, [mission])).toEqual([])
  })
  it('tell the missions with the same plan', () => {
    const [mission, other] = [named('one', { levels: room(1, 1) }), named('two', { levels: room(1, 1) })]
    expect(repetitionsOf(mission, [mission, other])).toEqual([expect.stringContaining('two (100%)')])
  })
  it('tell an objective seen too often in an era', () => {
    const others = ['two', 'three', 'four'].map((id) => named(id, taking))
    expect(repetitionsOf(named('one', taking), others)).toEqual([expect.stringContaining('take film')])
  })
})
