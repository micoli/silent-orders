import { distance, insidePolygon } from '../shared/geometry/polygon'
import { closestOn, lerp } from '../shared/geometry/segment'
import { spotsAround } from '../shared/mission/check'
import {
  airlocksOf,
  cutAt,
  type Mission,
  NODE_STEP,
  withAirlocks,
  withBlown,
  withBreach,
  withCut,
  withUnlocked,
} from '../shared/mission/compile'
import type { SpecialistKind, Spot } from '../shared/mission/schema'
import { findPath, type Ways, watersAround } from '../shared/space/path'
import { canPierce, canSee } from '../shared/space/sight'
import { guardsOf } from '../shared/world/guard'
import { ARM_REACH, DROWN_REACH, HACK, RIFLE, STEAK } from '../shared/world/rules'
import { chestAt, waysOf } from '../shared/world/specialist'
import { dogIdOf, placeOf } from './devices'
import type { HackDevice, Step, Walkthrough } from './walkthrough'

export interface Route {
  // The step it leads to, past the last one when leaving.
  step: number
  who: SpecialistKind
  // Every half cell, empty when there is no way.
  spots: Spot[]
  // The map at that moment, with its fences cut and its doors unlocked.
  mission: Mission
}

const spotAt = ([x, y, level = 0]: [number, number, number?]): Spot => ({ level, x, y })

const nodesWhere = ({ levels, columns }: Mission, level: number, isFine: (spot: Spot) => boolean): Spot[] =>
  Array.from(levels[level]!.free, (free, i) => ({ free, level, x: (i % columns) * NODE_STEP, y: Math.floor(i / columns) * NODE_STEP }))
    .filter(({ free, ...spot }) => free && isFine(spot))
    .map(({ level, x, y }) => ({ level, x, y }))

const patrolOf = (mission: Mission, guard: number): Spot[] => guardsOf(mission)[guard]?.patrol ?? []

// Where a step can be done, or where the mission can be left without a step.
export const goalsOf = (mission: Mission, step: Step | undefined): Spot[] => {
  if (!step) return nodesWhere(mission, mission.extraction.level, (spot) => insidePolygon(mission.extraction.points, spot))
  if ('detonate' in step) return []
  const objective = 'take' in step ? step.take : 'charge' in step ? step.charge : null
  if (objective !== null) {
    const goal = mission.objectives[objective]
    return goal && goal.kind !== 'quiet' ? spotsAround(mission, goal) : []
  }
  if ('wait' in step) return []
  if ('escort' in step) {
    const goal = mission.objectives[step.escort]
    const at = goal?.kind === 'escort' ? mission.wards[goal.group]?.members[0] : undefined
    return at ? nodesWhere(mission, at.level, (each) => distance(each, at) <= ARM_REACH) : []
  }
  if ('go' in step || 'hide' in step || 'cut' in step) {
    const spot = spotAt('go' in step ? step.go : 'hide' in step ? step.at : step.cut)
    return nodesWhere(mission, spot.level, (each) => distance(each, spot) <= ('cut' in step ? ARM_REACH : NODE_STEP))
  }
  if ('disable' in step) {
    const spot = placeOf(mission, step.disable)
    return nodesWhere(mission, spot.level, (each) => distance(each, spot) <= ARM_REACH)
  }
  if ('hack' in step) return hackingSpots(mission, step.hack)
  if ('refill' in step) {
    const at = mission.airStations[step.refill]
    return at ? nodesWhere(mission, at.level, (each) => distance(each, at) <= ARM_REACH) : []
  }
  if ('breach' in step) {
    const panel = mission.panels[step.breach]
    return panel ? nodesWhere(mission, panel.level, (each) => distance(closestOn(panel.opening, each), each) <= ARM_REACH) : []
  }
  if ('railgun' in step) {
    return patrolOf(mission, step.railgun).flatMap((stop) =>
      nodesWhere(mission, stop.level, (each) => distance(each, stop) <= RIFLE.reach && canPierce(mission, chestAt(each), chestAt(stop))),
    )
  }
  if ('drown' in step) return patrolOf(mission, step.drown).flatMap((stop) => watersAround(mission, stop, DROWN_REACH))
  // A dog keeps to its master.
  if ('steak' in step) {
    return patrolOf(mission, dogIdOf(mission, step.steak)).flatMap((stop) =>
      nodesWhere(mission, stop.level, (each) => distance(each, stop) <= STEAK.reach && canSee(mission, chestAt(each), chestAt(stop))),
    )
  }
  if ('snipe' in step) {
    return patrolOf(mission, step.snipe).flatMap((stop) =>
      nodesWhere(mission, stop.level, (each) => distance(each, stop) <= RIFLE.reach && canSee(mission, chestAt(each), chestAt(stop))),
    )
  }
  const id = 'stun' in step ? step.stun : 'knife' in step ? step.knife : 'uniform' in step ? step.uniform : 0
  return patrolOf(mission, id).flatMap(({ level, x, y }) => nodesWhere(mission, level, (each) => distance(each, { x, y }) <= 1))
}

// An airlock is hacked from either of its sides.
const hackingSpots = (mission: Mission, device: HackDevice): Spot[] => {
  const link = 'airlock' in device ? airlocksOf(mission)[device.airlock]! : null
  const places = link ? [link.from, link.to] : [placeOf(mission, device)]
  return places.flatMap((place) =>
    nodesWhere(mission, place.level, (each) => distance(each, place) <= HACK.reach && canSee(mission, chestAt(each), chestAt(place))),
  )
}

export const wayBetween = (mission: Mission, from: Spot, to: Spot, ways: Ways): Spot[] => {
  const spots: Spot[] = []
  let last = from
  for (const leg of findPath(mission, from, to, ways)) {
    const { level } = leg.to
    const parts = leg.link ? 1 : Math.max(1, Math.ceil(distance(last, leg.to) / NODE_STEP))
    for (let i = 1; i <= parts; i++) spots.push({ level, ...lerp(last, leg.to, i / parts) })
    last = leg.to
  }
  return spots
}

const closestTo = (from: Spot, spots: Spot[]): Spot | undefined =>
  spots.toSorted((a, b) => distance(a, from) - distance(b, from) || a.x - b.x)[0]

const afterStep = (mission: Mission, step: Step): Mission => {
  if ('charge' in step) return withBlown(mission, step.charge)
  if ('breach' in step) return withBreach(mission, step.breach)
  if ('hack' in step && 'lock' in step.hack) return withUnlocked(mission, step.hack.lock)
  if ('hack' in step && 'airlock' in step.hack) {
    const { airlock } = step.hack
    const locked = airlocksOf(mission).flatMap((link, i) => (!!link.locked !== (i === airlock) ? [i] : []))
    return withAirlocks(mission, locked)
  }
  if ('disable' in step && 'lock' in step.disable) return withUnlocked(mission, step.disable.lock)
  const cut = 'cut' in step && cutAt(mission, spotAt(step.cut))
  return cut ? withCut(mission, cut) : mission
}

// The map once these steps are done, with their fences cut and their doors unlocked.
export const missionAfter = (mission: Mission, steps: Walkthrough): Mission => steps.reduce(afterStep, mission)

// The most direct ways through a walkthrough, whatever the guards do.
export const routesOf = (start: Mission, steps: Walkthrough): Route[] => {
  const places = new Map(start.team.map(({ specialist, start }) => [specialist, start]))
  let mission = start
  const walk = (who: SpecialistKind, step: number): Route => {
    const from = places.get(who)!
    const goal = closestTo(from, goalsOf(mission, steps[step]))
    const spots = goal ? wayBetween(mission, from, goal, waysOf({ kind: who, carrying: null })) : []
    places.set(who, spots.at(-1) ?? from)
    return { step, who, spots, mission }
  }
  const routes = steps.flatMap((step, i) => {
    if (!places.has(step.who)) return []
    const route = walk(step.who, i)
    mission = afterStep(mission, step)
    return [route]
  })
  return [...routes, ...start.team.map(({ specialist }) => walk(specialist, steps.length))]
}
