import { describe, expect, it } from 'vitest'
import { compile } from '../shared/mission/compile'
import json from '../shared/mission/missions/twentieth-convoy.json'
import { missionSchema } from '../shared/mission/schema'
import { replay } from './player'
import { SOLUTIONS, WALKTHROUGHS } from './recorded'

const mission = compile(missionSchema.parse(json))

describe('the twentieth convoy', () => {
  it('has a way that saves all seventeen deportees', () => {
    const world = replay(mission, SOLUTIONS.get(json.id)!)
    expect(world.outcome).toBe('won')
    expect(world.wards).toHaveLength(17)
    expect(world.wards.filter(({ safe }) => safe)).toHaveLength(17)
  }, 30_000)

  it('is only won once all three wagons are led out', () => {
    const escorts = mission.objectives.flatMap((objective, i) => (objective.kind === 'escort' ? [{ ...objective, i }] : []))
    expect(escorts.map(({ optional }) => !!optional)).toEqual([false, false, false])
    const led = WALKTHROUGHS.get(json.id)!.flatMap((step) => ('escort' in step ? [step.escort] : []))
    expect(led).toEqual(escorts.map(({ i }) => i))
  })

  it('has events that press the escort out, none of which forces a choice', () => {
    const effects = (mission.events ?? []).flatMap((event) => event.effects.map(({ kind }) => kind))
    expect(effects).toEqual(['relief', 'relief'])
    const world = replay(mission, SOLUTIONS.get(json.id)!)
    expect(world.events?.every(({ fired }) => fired)).toBe(true)
  }, 30_000)
})
