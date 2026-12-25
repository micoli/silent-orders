import { distance, insidePolygon, polygonProblem } from '../geometry/polygon'
import { distanceToSegment, edgesOf, runsAlong } from '../geometry/segment'
import { findPath } from '../space/path'
import { canSee } from '../space/sight'
import { ARM_REACH, TAKE_REACH } from '../world/rules'
import { chestAt } from '../world/specialist'
import { CATALOG } from './catalog'
import { compile, fits, footprintOf, type Mission, pointsOf, segmentOf } from './compile'
import {
  type LevelJson,
  MAX_GUARDS,
  type MissionJson,
  missionSchema,
  type ObjectiveJson,
  type ShapeJson,
  type SpecialistKind,
  type Spot,
} from './schema'

const MIN_DOOR = 1

const problemsOfShapes = (json: MissionJson): string[] => {
  const shapes: [string, ShapeJson][] = [
    ...json.levels.flatMap(({ floors, rooms, surfaces }, i): [string, ShapeJson][] => [
      ...floors.map((shape, k): [string, ShapeJson] => [`Floor ${k + 1} of level ${i}`, shape]),
      ...rooms.map(({ name, shape }): [string, ShapeJson] => [`Room ${name} of level ${i}`, shape]),
      ...surfaces.map(({ kind, shape }, k): [string, ShapeJson] => [`Surface ${k + 1} (${kind}) of level ${i}`, shape]),
    ]),
    ['The extraction', json.extraction.shape],
    ...json.restricted.map(({ shape }, i): [string, ShapeJson] => [`Restricted zone ${i + 1}`, shape]),
    ...json.objectives.flatMap((each, i): [string, ShapeJson][] => (each.kind === 'reach' ? [[`Objective ${i + 1}`, each.shape]] : [])),
  ]
  return shapes.flatMap(([name, shape]) => {
    const points = pointsOf(shape)
    const problem = polygonProblem(points)
    if (problem) return [`${name} ${problem}`]
    return points.some(({ x, y }) => x > json.width || y > json.height) ? [`${name} is outside the map`] : []
  })
}

const problemsOfFurniture = (json: MissionJson): string[] =>
  json.levels.flatMap(({ furniture }, i) =>
    furniture.flatMap(({ model, x, y }) => {
      if (!CATALOG.has(model)) return [`There is no model named ${model}`]
      return x > json.width || y > json.height ? [`A ${model} of level ${i} is outside the map`] : []
    }),
  )

const spotOfObjective = (objective: ObjectiveJson): { level: number } | null => {
  if (objective.kind === 'quiet') return null
  return objective.kind === 'take' ? objective.at : objective.kind === 'destroy' ? objective.target : objective
}

const problemsOfTargets = (json: MissionJson): string[] =>
  json.objectives.flatMap((objective) => {
    if (objective.kind !== 'destroy') return []
    if (!CATALOG.has(objective.target.model)) return [`There is no model named ${objective.target.model}`]
    return json.team.some(({ specialist }) => specialist === 'sapper') || objective.optional
      ? []
      : ['Only a sapper can destroy a target, and there is none']
  })

const problemsOfDoors = (json: MissionJson): string[] =>
  json.levels.flatMap(({ rooms, walls, fences, doors }, i) => {
    const barriers = [...rooms.flatMap(({ shape }) => edgesOf(pointsOf(shape))), ...[...walls, ...fences].map(segmentOf)]
    return doors.flatMap((door) => {
      const opening = segmentOf(door)
      const name = `The door at ${door.from.join(', ')} of level ${i}`
      if (Math.hypot(opening.b.x - opening.a.x, opening.b.y - opening.a.y) < MIN_DOOR) return [`${name} is narrower than a cell`]
      return runsAlong(barriers, opening) ? [] : [`${name} runs along no wall or fence`]
    })
  })

const problemsOfLevels = (json: MissionJson): string[] => {
  const spots: [string, { level: number }][] = [
    ...json.team.map(({ specialist, start }): [string, Spot] => [`The start of the ${specialist}`, start]),
    ...json.links.flatMap(({ kind, from, to }, i): [string, Spot][] => [
      [`The bottom of ${kind} ${i + 1}`, from],
      [`The top of ${kind} ${i + 1}`, to],
    ]),
    ...json.guards.flatMap(({ patrol }, i) => patrol.map((stop, k): [string, Spot] => [`Stop ${k + 1} of guard ${i + 1}`, stop])),
    ...json.alarms.map((alarm, i): [string, Spot] => [`Alarm ${i + 1}`, alarm]),
    ...(json.reinforcements ? [['The entry of the reinforcements', json.reinforcements.entry] as [string, Spot]] : []),
    ['The extraction', json.extraction],
    ...json.restricted.map((zone, i): [string, { level: number }] => [`Restricted zone ${i + 1}`, zone]),
    ...json.objectives.flatMap((each, i): [string, { level: number }][] => {
      const at = spotOfObjective(each)
      return at ? [[`Objective ${i + 1}`, at]] : []
    }),
  ]
  return spots
    .filter(([, { level }]) => level >= json.levels.length)
    .map(([name, { level }]) => `${name} is on level ${level}, which does not exist`)
}

const problemsOfLinks = (json: MissionJson): string[] =>
  json.links.filter(({ from, to }) => to.level !== from.level + 1).map(({ kind }, i) => `Link ${i + 1} (${kind}) must go up by one level`)

const problemsOfReach = (json: MissionJson, mission: Mission): string[] => {
  const stands = ({ level, x, y }: Spot) => fits(mission.levels[level]!, { x, y })
  const starts = json.team.filter(({ start }) => !stands(start)).map(({ specialist }) => `The ${specialist} does not fit at their start`)
  const links = mission.links.flatMap(({ kind, from, to }, i) =>
    stands(from) && stands(to) ? [] : [`An end of ${kind} ${i + 1} is blocked`],
  )
  if (starts.length || links.length) return [...starts, ...links]
  const { level, points } = mission.extraction
  const goals = Array.from({ length: mission.columns * mission.rows }, (_, i) => ({
    level,
    x: (i % mission.columns) / 2,
    y: Math.floor(i / mission.columns) / 2,
  })).filter((spot) => insidePolygon(points, spot) && stands(spot))
  if (goals.length < json.team.length) return ['The extraction is too small for the team']
  const reaches = ({ specialist, start }: MissionJson['team'][number], spot: Spot) =>
    findPath(mission, start, spot, specialist === 'infiltrator').length > 0
  const someone = (spot: Spot, only?: SpecialistKind) => json.team.some((who) => (!only || who.specialist === only) && reaches(who, spot))
  return [
    ...json.team.filter((who) => !reaches(who, goals[0]!)).map(({ specialist }) => `The ${specialist} cannot reach the extraction`),
    ...mission.links
      .filter(({ to }) => !someone(to))
      .map(({ kind, to }) => `The ${kind} at ${to.x}, ${to.y} leads to a place nobody can reach`),
    ...json.objectives.flatMap((objective, i) => {
      if (objective.kind === 'quiet') return []
      const only = objective.kind === 'destroy' ? 'sapper' : undefined
      return spotsAround(mission, objective).some((spot) => someone(spot, only)) ? [] : [`Nobody can reach objective ${i + 1}`]
    }),
  ]
}

const spotsAround = (mission: Mission, objective: Exclude<ObjectiveJson, { kind: 'quiet' }>): Spot[] => {
  const { level } = objective.kind === 'reach' ? objective : objective.kind === 'take' ? objective.at : objective.target
  const points = Array.from({ length: mission.columns * mission.rows }, (_, i) => i)
    .filter((i) => mission.levels[level]!.free[i])
    .map((i) => ({ level, x: (i % mission.columns) / 2, y: Math.floor(i / mission.columns) / 2 }))
  if (objective.kind === 'reach') return points.filter((point) => insidePolygon(pointsOf(objective.shape), point)).slice(0, 3)
  if (objective.kind === 'take')
    return points.filter((point) => distance(point, objective.at) <= TAKE_REACH && canSee(mission, chestAt(point), chestAt(objective.at)))
  const sides = edgesOf(footprintOf(objective.target))
  return points.filter((point) => sides.some((side) => distanceToSegment(side, point) <= ARM_REACH))
}

const problemsOfGuards = (json: MissionJson, mission: Mission): string[] => {
  const stands = ({ level, x, y }: Spot) => fits(mission.levels[level]!, { x, y })
  const patrols = json.guards.flatMap(({ patrol }, i) => {
    const blocked = patrol.flatMap((stop, k) => (stands(stop) ? [] : [`Stop ${k + 1} of guard ${i + 1} is blocked`]))
    if (blocked.length || patrol.length < 2) return blocked
    return patrol.flatMap((stop, k) => {
      const next = (k + 1) % patrol.length
      return findPath(mission, stop, patrol[next]!).length ? [] : [`Guard ${i + 1} cannot walk from stop ${k + 1} to stop ${next + 1}`]
    })
  })
  const alarms = json.alarms.flatMap((alarm, i) => (stands(alarm) ? [] : [`Alarm ${i + 1} is blocked`]))
  const { reinforcements } = json
  if (!reinforcements) return [...patrols, ...alarms]
  if (!json.alarms.length) return [...patrols, 'Reinforcements need an alarm to call them']
  if (!stands(reinforcements.entry)) return [...patrols, ...alarms, 'The entry of the reinforcements is blocked']
  const cutOff = json.alarms.flatMap((alarm, i) =>
    findPath(mission, reinforcements.entry, alarm).length ? [] : [`The reinforcements cannot reach alarm ${i + 1}`],
  )
  return [...patrols, ...alarms, ...(alarms.length ? [] : cutOff)]
}

const isInFence = ({ rooms, walls }: LevelJson, door: LevelJson['doors'][number]) =>
  !runsAlong([...rooms.flatMap(({ shape }) => edgesOf(pointsOf(shape))), ...walls.map(segmentOf)], segmentOf(door))

// Everything that keeps a mission from being played, empty when it can be.
export const missionProblems = (json: MissionJson): string[] => {
  const kinds = json.team.map(({ specialist }) => specialist)
  const twice = new Set(kinds).size < kinds.length ? ['A specialist is in the team twice'] : []
  const guards = json.guards.reduce((sum, { followers }) => sum + 1 + followers, json.reinforcements?.count ?? 0)
  const crowd = guards > MAX_GUARDS ? [`${guards} guards with the reinforcements, for at most ${MAX_GUARDS}`] : []
  const plan = [
    ...twice,
    ...crowd,
    ...problemsOfShapes(json),
    ...problemsOfFurniture(json),
    ...problemsOfLevels(json),
    ...problemsOfLinks(json),
    ...problemsOfDoors(json),
    ...problemsOfTargets(json),
  ]
  if (plan.length) return plan
  // With a sapper, no fence stops the team; the guards still go around.
  const opened = json.team.some(({ specialist }) => specialist === 'sapper')
    ? {
        ...json,
        levels: json.levels.map((level) => ({ ...level, fences: [], doors: level.doors.filter((door) => !isInFence(level, door)) })),
      }
    : json
  return [...problemsOfReach(json, compile(opened)), ...problemsOfGuards(json, compile(json))]
}

export const parseMission = (data: unknown): MissionJson => {
  const json = missionSchema.parse(data)
  const problems = missionProblems(json)
  if (problems.length) throw new Error(`Mission ${json.id} cannot be played:\n${problems.join('\n')}`)
  return json
}
