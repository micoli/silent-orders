import { distance, insidePolygon } from '../shared/geometry/polygon'
import { lerp } from '../shared/geometry/segment'
import { spotsAround } from '../shared/mission/check'
import { cutAt, type Mission, NODE_STEP, withCut } from '../shared/mission/compile'
import type { SpecialistKind, Spot } from '../shared/mission/schema'
import { findPath } from '../shared/space/path'
import { guardsOf } from '../shared/world/guard'
import { ARM_REACH } from '../shared/world/rules'
import type { Step, Walkthrough } from './walkthrough'

export interface Route {
  // The step it leads to, past the last one when leaving.
  step: number
  who: SpecialistKind
  // Every half cell, empty when there is no way.
  spots: Spot[]
  // The map at that moment, with its fences cut.
  mission: Mission
}

const spotAt = ([x, y, level = 0]: [number, number, number?]): Spot => ({ level, x, y })

const nodesWhere = ({ levels, columns }: Mission, level: number, isFine: (spot: Spot) => boolean): Spot[] =>
  Array.from(levels[level]!.free, (free, i) => ({ free, level, x: (i % columns) * NODE_STEP, y: Math.floor(i / columns) * NODE_STEP }))
    .filter(({ free, ...spot }) => free && isFine(spot))
    .map(({ level, x, y }) => ({ level, x, y }))

// Where a step can be done, or where the mission can be left without a step.
export const goalsOf = (mission: Mission, step: Step | undefined): Spot[] => {
  if (!step) return nodesWhere(mission, mission.extraction.level, (spot) => insidePolygon(mission.extraction.points, spot))
  const objective = 'take' in step ? step.take : 'charge' in step ? step.charge : null
  if (objective !== null) {
    const goal = mission.objectives[objective]
    return goal && goal.kind !== 'quiet' ? spotsAround(mission, goal) : []
  }
  if ('go' in step || 'hide' in step || 'cut' in step) {
    const spot = spotAt('go' in step ? step.go : 'hide' in step ? step.at : step.cut)
    return nodesWhere(mission, spot.level, (each) => distance(each, spot) <= ('cut' in step ? ARM_REACH : NODE_STEP))
  }
  const id = 'stun' in step ? step.stun : 'knife' in step ? step.knife : 'uniform' in step ? step.uniform : 0
  const patrol = guardsOf(mission)[id]?.patrol ?? []
  return patrol.flatMap(({ level, x, y }) => nodesWhere(mission, level, (each) => distance(each, { x, y }) <= 1))
}

export const wayBetween = (mission: Mission, from: Spot, to: Spot, climbs: boolean): Spot[] => {
  const spots: Spot[] = []
  let last = from
  for (const leg of findPath(mission, from, to, climbs)) {
    const { level } = leg.to
    const parts = leg.link ? 1 : Math.max(1, Math.ceil(distance(last, leg.to) / NODE_STEP))
    for (let i = 1; i <= parts; i++) spots.push({ level, ...lerp(last, leg.to, i / parts) })
    last = leg.to
  }
  return spots
}

const closestTo = (from: Spot, spots: Spot[]): Spot | undefined =>
  spots.toSorted((a, b) => distance(a, from) - distance(b, from) || a.x - b.x)[0]

const afterCut = (mission: Mission, step: Step): Mission => {
  const cut = 'cut' in step && cutAt(mission, spotAt(step.cut))
  return cut ? withCut(mission, cut) : mission
}

// The map once these steps are done, with their fences cut.
export const missionAfter = (mission: Mission, steps: Walkthrough): Mission => steps.reduce(afterCut, mission)

// The most direct ways through a walkthrough, whatever the guards do.
export const routesOf = (start: Mission, steps: Walkthrough): Route[] => {
  const places = new Map(start.team.map(({ specialist, start }) => [specialist, start]))
  let mission = start
  const walk = (who: SpecialistKind, step: number): Route => {
    const from = places.get(who)!
    const goal = closestTo(from, goalsOf(mission, steps[step]))
    const spots = goal ? wayBetween(mission, from, goal, who === 'infiltrator') : []
    places.set(who, spots.at(-1) ?? from)
    return { step, who, spots, mission }
  }
  const routes = steps.flatMap((step, i) => {
    if (!places.has(step.who)) return []
    const route = walk(step.who, i)
    mission = afterCut(mission, step)
    return [route]
  })
  return [...routes, ...start.team.map(({ specialist }) => walk(specialist, steps.length))]
}
