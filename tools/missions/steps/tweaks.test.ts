import { expect, it } from 'vitest'
// @ts-expect-error a script without types
import { blamedOf, exitsOf, gentleTweaks, neededOf, originalNames } from './tweaks.mjs'

const sentry = (x: number, y: number) => ({ kind: 'sentry', patrol: [{ level: 0, x, y, wait: 0, facing: 180 }] })
const definition = {
  width: 30,
  height: 20,
  levels: [{ rooms: [{ shape: { x: 8, y: 4, width: 6, height: 6 } }] }],
  guards: [sentry(25, 15), sentry(13, 7)],
}
const spot = { level: 0, x: 9, y: 7 }
const diagnosis = { at: { level: 0, x: 24, y: 15 }, goal: spot, watchers: [{ watch: 'guard 1', share: 1 }], barrages: [] }

it('blames the guards who watch before those who are close', () => {
  expect(blamedOf(definition, diagnosis)).toEqual(['guard 1', 'guard 0'])
})

it('keeps the masters of dogs, and blames them for what their dog sees', () => {
  const kennel = { ...definition, walkthrough: [], dogs: [{ master: 0 }] }
  expect(neededOf(kennel)).toEqual(['guard 0'])
  const barked = { ...diagnosis, watchers: [{ watch: undefined, share: 1 }] }
  expect(blamedOf(kennel, barked)).toEqual(['guard 0', 'guard 1'])
})

it('keeps the guards named by events, and takes a hidden dog for no guard', () => {
  const events = [
    { trigger: { kind: 'guard', guard: 1 }, effects: [{ kind: 'fuse', objective: 0 }] },
    { trigger: { kind: 'time', seconds: 1 }, effects: [{ kind: 'relief', guard: 0 }] },
  ]
  const walkthrough = [
    { who: 'handler', steak: 0 },
    { who: 'handler', hide: 2 },
  ]
  expect(neededOf({ ...definition, dogs: [{ master: 0 }], events, walkthrough })).toEqual(['guard 1', 'guard 0', 'guard 0'])
})

it('never moves a guard out of their room, and names them as before any was left out', () => {
  const moves = gentleTweaks(definition, {}, diagnosis, originalNames(['guard 1', 'guard 2'])).flatMap(
    (tweak: { moves: { watch: string; change: { x?: number } }[] }) => tweak.moves,
  )
  const ofGuard = moves.filter(({ watch }: { watch: string }) => watch === 'guard 3')
  expect(ofGuard.length).toBeGreaterThan(0)
  expect(ofGuard.every(({ change }: { change: { x?: number } }) => change.x === undefined || change.x <= 14)).toBe(true)
})

it('turns cameras, and makes vehicles wait without changing their way', () => {
  const patrol = [
    { level: 0, x: 4, y: 7 },
    { level: 0, x: 20, y: 7 },
  ]
  const watch = { guards: [], cameras: [{ level: 0, x: 9, y: 5, facing: 90 }], vehicles: [{ model: 'jeep', patrol, crew: [{}] }] }
  const seen = { ...diagnosis, watchers: ['camera 0', 'vehicle 0'].map((name) => ({ watch: name, share: 1 })) }
  const tweaks = gentleTweaks({ ...definition, ...watch }, {}, seen, originalNames())
  const changes = (name: string) =>
    tweaks
      .flatMap(({ moves }: { moves: { watch: string; change: object }[] }) => moves)
      .filter((move: { watch: string }) => move.watch === name)
      .map(({ change }: { change: object }) => change)
  expect(changes('camera 0')).toEqual([{ facing: 45 }, { facing: 135 }, { sweep: 40 }])
  expect(changes('vehicle 0')).toEqual([{ wait: 4 }, { wait: 8 }])
})

it('proposes no way out in the vacuum', () => {
  const team = [{ start: { level: 0, x: 4, y: 4 } }]
  expect(exitsOf({ ...definition, team }).length).toBeGreaterThan(0)
  expect(exitsOf({ ...definition, team, airless: true })).toEqual([])
})

it('leaves in whom the walkthrough counts on, cameras to hack or disable included', () => {
  const walkthrough = [
    { who: 'technician', hack: { camera: 1 } },
    { who: 'technician', disable: { camera: 0 } },
    { who: 'technician', hack: { lock: 0 } },
    { who: 'marksman', railgun: 2 },
    { who: 'infiltrator', go: [1, 1] },
  ]
  expect(neededOf({ ...definition, cameras: [{}, {}], walkthrough })).toEqual(['camera 1', 'camera 0', 'camera 0'])
})
