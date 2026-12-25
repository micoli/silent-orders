import { insidePolygon, polygonProblem } from '../geometry/polygon'
import { edgesOf, runsAlong } from '../geometry/segment'
import { findPath } from '../space/path'
import { compile, fits, type Mission, pointsOf, segmentOf } from './compile'
import { type MissionJson, missionSchema, type ShapeJson, type Spot } from './schema'

const MIN_DOOR = 1

const problemsOfShapes = (json: MissionJson): string[] => {
  const shapes: [string, ShapeJson][] = [
    ...json.levels.flatMap(({ floors, rooms, furniture }, i): [string, ShapeJson][] => [
      ...floors.map((shape, k): [string, ShapeJson] => [`Floor ${k + 1} of level ${i}`, shape]),
      ...rooms.map(({ name, shape }): [string, ShapeJson] => [`Room ${name} of level ${i}`, shape]),
      ...furniture.map(({ model, shape }): [string, ShapeJson] => [`A ${model} of level ${i}`, shape]),
    ]),
    ['The extraction', json.extraction.shape],
  ]
  return shapes.flatMap(([name, shape]) => {
    const points = pointsOf(shape)
    const problem = polygonProblem(points)
    if (problem) return [`${name} ${problem}`]
    return points.some(({ x, y }) => x > json.width || y > json.height) ? [`${name} is outside the map`] : []
  })
}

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
    ['The extraction', json.extraction],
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
  return [
    ...json.team
      .filter(({ start }) => !findPath(mission, start, goals[0]!).length)
      .map(({ specialist }) => `The ${specialist} cannot reach the extraction`),
    ...mission.links
      .filter(({ to }) => !findPath(mission, json.team[0]!.start, to).length)
      .map(({ kind, to }) => `The ${kind} at ${to.x}, ${to.y} leads to a place nobody can reach`),
  ]
}

// Everything that keeps a mission from being played, empty when it can be.
export const missionProblems = (json: MissionJson): string[] => {
  const kinds = json.team.map(({ specialist }) => specialist)
  const twice = new Set(kinds).size < kinds.length ? ['A specialist is in the team twice'] : []
  const plan = [...twice, ...problemsOfShapes(json), ...problemsOfLevels(json), ...problemsOfLinks(json), ...problemsOfDoors(json)]
  return plan.length ? plan : problemsOfReach(json, compile(json))
}

export const parseMission = (data: unknown): MissionJson => {
  const json = missionSchema.parse(data)
  const problems = missionProblems(json)
  if (problems.length) throw new Error(`Mission ${json.id} cannot be played:\n${problems.join('\n')}`)
  return json
}
