import { describe, expect, it } from 'vitest'
import { compile } from '../shared/mission/compile'
import json from '../shared/mission/missions/box-of-sweets.json'
import { missionSchema } from '../shared/mission/schema'
import { playThrough, STEADY } from './player'
import type { Walkthrough } from './walkthrough'
import walkthrough from './walkthroughs/box-of-sweets.json'

const mission = compile(missionSchema.parse(json))
const box = mission.objectives.find(({ kind }) => kind === 'take')!

const failureOf = (walkthrough: Walkthrough, team = mission.team) => playThrough({ ...mission, team }, walkthrough, STEADY).failure?.reason

describe('the box of sweets', () => {
  it('lies where only a climber gets', () => {
    expect(box).toMatchObject({ at: { level: 1 } })
    expect(mission.links.map(({ kind }) => kind)).toEqual(['climb'])
  })

  it('is out of reach of the spy alone', () => {
    const spy = mission.team.filter(({ specialist }) => specialist === 'spy')
    expect(failureOf([{ who: 'spy', take: 1 }], spy)).toBeDefined()
  })

  it('stays there when the infiltrator only walks to the metro', () => {
    expect(
      failureOf([
        { who: 'infiltrator', go: [3.5, 32.5] },
        { who: 'spy', take: 1 },
      ]),
    ).toBeDefined()
  }, 120_000)

  it('has a mark the infiltrator cannot read unseen on their own', () => {
    expect(
      failureOf([
        { who: 'infiltrator', take: 1 },
        { who: 'infiltrator', go: [48, 4] },
      ]),
    ).toBeDefined()
  }, 120_000)

  it('cannot be won without its crowds', () => {
    expect(playThrough({ ...mission, crowds: [], strollers: [] }, walkthrough as Walkthrough, STEADY).failure).not.toBeNull()
  }, 120_000)
})
