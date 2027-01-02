import { expect, it } from 'vitest'
// @ts-expect-error a script without types
import { tweaked } from './author.mjs'

const guard = (x: number, followers = 0) => ({ kind: 'patroller', followers, patrol: [{ level: 0, x, y: 1, wait: 2 }] })
const definition = {
  levels: [{ furniture: [] }, {}],
  guards: [guard(1, 1), guard(2), guard(3)],
  walkthrough: [{ who: 'infiltrator', stun: 3 }],
  extraction: 'here',
}

const dogged = { ...definition, dogs: [{ master: 2 }, { master: 3 }] }

it('keeps each dog with its master, and names the same dog, once others are left out', () => {
  // Guards 0 and 1 are the first and its follower: guard 2 leaves, then the dog of the last is number 3.
  const walkthrough = [{ who: 'infiltrator', stun: 5 }]
  const left = tweaked({ ...dogged, dogs: [{ master: 3 }], walkthrough }, { drop: ['guard 1'] })
  expect(left.dogs).toEqual([{ master: 2 }])
  expect(left.walkthrough).toEqual([{ who: 'infiltrator', stun: 4 }])
  expect(tweaked(dogged, { drop: ['guard 1'] }).dogs).toEqual([{ master: 2 }])
  expect(tweaked(definition, {})).not.toHaveProperty('dogs')
})

it('renumbers the guards of the events and the hidden dog once others are left out', () => {
  const events = [
    { trigger: { kind: 'guard', guard: 3 }, effects: [{ kind: 'fuse', objective: 0 }] },
    { trigger: { kind: 'time', seconds: 1 }, effects: [{ kind: 'relief', guard: 4 }] },
  ]
  // Dog 5 is the second of the two, after the four guards.
  const walkthrough = [{ who: 'handler', hide: 5 }]
  const left = tweaked({ ...dogged, events, walkthrough }, { drop: ['guard 0'] })
  expect(left.events[0].trigger.guard).toBe(1)
  expect(left.events[1].effects[0].guard).toBe(2)
  expect(left.walkthrough).toEqual([{ who: 'handler', hide: 3 }])
})

it('still names the same guard once others are left out', () => {
  const { guards, walkthrough } = tweaked(definition, { drop: ['guard 0'] })
  expect(guards.map(({ patrol }: { patrol: { x: number }[] }) => patrol[0]!.x)).toEqual([2, 3])
  expect(walkthrough).toEqual([{ who: 'infiltrator', stun: 1 }])
})

it('changes the stops of a guard by their place before any is left out', () => {
  const { guards } = tweaked(definition, { drop: ['guard 0'], moves: [{ watch: 'guard 2', stop: 0, change: { wait: 6 } }] })
  expect(guards[1].patrol).toEqual([{ level: 0, x: 3, y: 1, wait: 6 }])
})

it('turns and leaves out cameras, drones and vehicles too', () => {
  const crew = [{ facing: 0 }, { facing: 90 }]
  const watch = {
    cameras: [{ facing: 0, sweep: 90 }, { facing: 90 }],
    vehicles: [{ crew, patrol: [] }],
    walkthrough: [{ who: 'spy', uniform: 5 }],
  }
  const moves = [{ watch: 'camera 0', change: { sweep: 30 } }]
  const left = tweaked({ ...definition, ...watch }, { moves, drop: ['camera 1', 'vehicle 0'] })
  expect(left).toMatchObject({ cameras: [{ facing: 0, sweep: 30 }], vehicles: [], walkthrough: [{ uniform: 4 }] })
  expect(left).not.toHaveProperty('drones')
})

it('adds cover on its level and leaves the definition as it was', () => {
  const { levels } = tweaked(definition, { cover: [{ level: 1, model: 'crate', x: 4, y: 4, turn: 0 }] })
  expect(levels).toEqual([{ furniture: [] }, { furniture: [{ model: 'crate', x: 4, y: 4, turn: 0 }] }])
  expect(definition.levels[1]).toEqual({})
})

it('gives a camera to hack its new number once another is left out', () => {
  const cameras = [{ facing: 0 }, { facing: 90 }, { facing: 180 }]
  const walkthrough = [{ who: 'technician', hack: { camera: 2 } }]
  expect(tweaked({ ...definition, cameras, walkthrough }, { drop: ['camera 0'] }).walkthrough).toEqual([
    { who: 'technician', hack: { camera: 1 } },
  ])
})
