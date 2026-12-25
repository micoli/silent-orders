import { compile } from './compile'
import { type MissionJson, missionSchema } from './schema'

type Plan = Partial<Record<'levels' | 'links' | 'extraction' | 'team' | 'guards' | 'alarms' | 'reinforcements', unknown>>

// A 16 by 12 open field with two specialists, to be completed by each test.
export const planOf = (plan: Plan = {}, size = { width: 16, height: 12 }): MissionJson =>
  missionSchema.parse({
    format: 1,
    id: 'test',
    name: { fr: 'Test', en: 'Test' },
    era: 'cold-war',
    ...size,
    team: [
      { specialist: 'infiltrator', start: { level: 0, x: 2, y: 2 } },
      { specialist: 'spy', start: { level: 0, x: 2, y: 4 } },
    ],
    levels: [{}],
    extraction: { level: 0, shape: { x: 12, y: 8, width: 3, height: 3 } },
    ...plan,
  })

export const missionOf = (plan?: Plan, size?: { width: number; height: number }) => compile(planOf(plan, size))

// A 6 by 6 building whose upper level is an open terrace, with a ladder on its left side.
export const HOUSE = {
  levels: [
    { rooms: [{ name: 'hall', shape: { x: 6, y: 3, width: 6, height: 6 } }], doors: [{ from: [8, 9], to: [9, 9] }] },
    { floors: [{ x: 6, y: 3, width: 6, height: 6 }] },
  ],
  links: [{ kind: 'ladder', from: { level: 0, x: 5.5, y: 6 }, to: { level: 1, x: 6.5, y: 6 } }],
}
