import { expect, it } from 'vitest'
import { compile } from '../shared/mission/compile'
import { MISSIONS } from '../shared/mission/missions'
import { missionSchema } from '../shared/mission/schema'
import { precheck } from './precheck'
import { WALKTHROUGHS } from './recorded'

const bank = MISSIONS.find(({ id }) => id === 'bank')!
const walk = WALKTHROUGHS.get('bank')!

it('rules nothing out in a proved mission', () => {
  expect(precheck(compile(bank), walk)).toEqual([])
})

it('names the step whose goal is watched all the time', () => {
  const { at } = bank.objectives[0] as { at: { level: number; x: number; y: number } }
  const sentries = [
    [0, 2, 270],
    [-2, 0, 0],
    [2, 0, 180],
    [0, -2, 90],
  ].map(([dx, dy, facing]) => ({ kind: 'sentry', patrol: [{ level: at.level, x: at.x + dx!, y: at.y + dy!, wait: 0, facing }] }))
  const watched = missionSchema.parse({ ...bank, guards: [...bank.guards, ...sentries] })
  expect(precheck(compile(watched), walk).map(({ step }) => step)).toEqual([0])
})
