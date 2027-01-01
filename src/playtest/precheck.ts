import type { Mission } from '../shared/mission/compile'
import { guardsOf } from '../shared/world/guard'
import { namesOf, type WatcherName } from './devices'
import { type Diagnosis, diagnose } from './diagnosis'
import { routesOf } from './routes'
import type { Step, Walkthrough } from './walkthrough'

// Those whom a step takes out of the watch.
const silencedBy = (names: WatcherName[], step: Step): WatcherName[] => {
  const guard = ['stun', 'knife', 'drown', 'snipe', 'railgun'].map((order) => (step as Record<string, unknown>)[order])
  const device = 'disable' in step ? step.disable : 'hack' in step ? step.hack : null
  if (device && 'camera' in device) return [`camera ${device.camera}`]
  if ('steak' in step) return [`dog ${step.steak}`]
  return guard.flatMap((id) => (typeof id === 'number' ? [names[id]!] : []))
}

// Vehicle crews have no patrol to aim at: nothing is told of a step against one of them.
const isAimedAtCrew = (mission: Mission, step: Step): boolean =>
  Object.entries(step).some(
    ([order, id]) => ['stun', 'knife', 'drown', 'snipe', 'railgun', 'uniform'].includes(order) && Number(id) >= guardsOf(mission).length,
  )

// The steps that calm patrols alone already rule out, told without playing.
export const precheck = (mission: Mission, steps: Walkthrough): Diagnosis[] => {
  const places = new Map(mission.team.map(({ specialist, start }) => [specialist, start]))
  const names = namesOf(mission)
  const silenced = new Set<WatcherName>()
  const disguised = new Set<string>()
  return routesOf(mission, steps)
    .filter(({ step }) => step < steps.length)
    .flatMap(({ step, who, spots, mission: map }) => {
      const at = places.get(who)!
      places.set(who, spots.at(-1) ?? at)
      const found = diagnose(map, steps, { reason: 'cannot do it unseen', step, who, at })
      const order = steps[step]!
      const isExcused = disguised.has(who) || isAimedAtCrew(mission, order) || found.watchers.some(({ watch }) => silenced.has(watch))
      const isBlocked = !isExcused && (!found.goal || found.left === null || found.opening < found.needed)
      for (const watch of silencedBy(names, order)) silenced.add(watch)
      if ('uniform' in order) disguised.add(who)
      return isBlocked ? [found] : []
    })
}
