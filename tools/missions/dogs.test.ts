import { expect, it } from 'vitest'
import { CATALOG } from '../../src/shared/mission/catalog'
import { missionProblems } from '../../src/shared/mission/check'
import { compile, fits } from '../../src/shared/mission/compile'
import { missionSchema } from '../../src/shared/mission/schema'
// @ts-expect-error a script without types
import { buildMission } from './author.mjs'
import { definitionSchema } from './definition'

const game = { CATALOG, compile, fits, missionSchema, missionProblems }

const at = (x: number, y: number) => ({ level: 0, x, y })
const name = { fr: 'x', en: 'x' }
const definition = {
  id: 'camp',
  name,
  era: '1943',
  width: 80,
  height: 60,
  team: ['spy', 'sapper', 'infiltrator', 'technician', 'handler'].map((specialist, i) => ({
    specialist,
    start: at(4 + 2 * i, 56),
    ...(specialist === 'handler' && { supplies: { steaks: 5 } }),
  })),
  levels: [{}],
  guards: Array.from({ length: 22 }, (_, i) => ({ kind: 'sentry', patrol: [at(5 + (i % 11) * 6, i < 11 ? 10 : 30)] })),
  dogs: [0, 3, 6, 11, 21].map((master) => ({ master })),
  objectives: [{ kind: 'take', name, optional: true, item: 'steaks', at: at(70, 50) }],
  extraction: { level: 0, shape: { x: 74, y: 54, width: 5, height: 5 } },
  walkthrough: [{ who: 'handler', take: 0 }],
}

it('builds a large camp with dogs and their handler', () => {
  const { json, problems } = buildMission(game, definition)
  expect(problems).toEqual([])
  expect(json.dogs).toEqual(definition.dogs)
  expect(json.team.at(-1)).toMatchObject({ specialist: 'handler', supplies: { steaks: 5 } })
})

it('refuses the dog handler without dogs, or in 2350', () => {
  const messagesOf = (change: object) => definitionSchema.safeParse({ ...definition, ...change }).error?.issues.map((each) => each.message)
  expect(messagesOf({ dogs: [] })).toEqual(['The dog handler only plays a mission with dogs'])
  expect(messagesOf({ era: '2350' })).toContain('There is no dog handler in 2350')
})

it('tells of a dog without a master', () => {
  expect(buildMission(game, { ...definition, dogs: [{ master: 22 }] }).problems).toEqual(['Dog 1 has a missing master'])
})
