import { distance, insideAny, insidePolygon, polygonProblem } from '../geometry/polygon'
import { distanceBetween, distanceToSegment, edgesOf, runsAlong, type Segment } from '../geometry/segment'
import { findPath } from '../space/path'
import { canSee } from '../space/sight'
import { ARM_REACH, TAKE_REACH } from '../world/rules'
import { chestAt, waysOf } from '../world/specialist'
import { CATALOG } from './catalog'
import { compartmentAt, compile, doorSides, fits, footprintOf, type Mission, pointsOf, segmentOf, WALL_HALF } from './compile'
import {
  type LevelJson,
  MAX_GUARDS,
  MAX_MACHINES,
  type MissionJson,
  missionSchema,
  type ObjectiveJson,
  type ShapeJson,
  type SpecialistKind,
  type Spot,
} from './schema'
import { VEHICLES } from './vehicles'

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
    ...json.vehicles.flatMap(({ patrol }, i) => patrol.map((stop, k): [string, Spot] => [`Stop ${k + 1} of vehicle ${i + 1}`, stop])),
    ...json.drones.flatMap(({ patrol }, i) => patrol.map((stop, k): [string, Spot] => [`Stop ${k + 1} of drone ${i + 1}`, stop])),
    ...json.cameras.map((camera, i): [string, Spot] => [`Camera ${i + 1}`, camera]),
    ...json.alarms.map((alarm, i): [string, Spot] => [`Alarm ${i + 1}`, alarm]),
    ...json.airStations.map((station, i): [string, Spot] => [`Air station ${i + 1}`, station]),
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
  json.links.flatMap(({ kind, from, to }, i) => {
    if (kind === 'airlock') return to.level === from.level ? [] : [`Link ${i + 1} (${kind}) must stay on one level`]
    return to.level === from.level + 1 ? [] : [`Link ${i + 1} (${kind}) must go up by one level`]
  })

const problemsOfReach = (json: MissionJson, mission: Mission): string[] => {
  const stands = ({ level, x, y }: Spot) => fits(mission.levels[level]!, { x, y })
  const starts = json.team.filter(({ start }) => !stands(start)).map(({ specialist }) => `The ${specialist} does not fit at their start`)
  const links = mission.links.flatMap(({ kind, from, to }, i) =>
    stands(from) && stands(to) ? [] : [`An end of ${kind} ${i + 1} is blocked`],
  )
  const stations = mission.airStations.flatMap((station, i) => (stands(station) ? [] : [`Air station ${i + 1} is blocked`]))
  if (starts.length || links.length || stations.length) return [...starts, ...links, ...stations]
  const { level, points } = mission.extraction
  const goals = Array.from({ length: mission.columns * mission.rows }, (_, i) => ({
    level,
    x: (i % mission.columns) / 2,
    y: Math.floor(i / mission.columns) / 2,
  })).filter((spot) => insidePolygon(points, spot) && stands(spot))
  if (goals.length < json.team.length) return ['The extraction is too small for the team']
  const reaches = ({ specialist, start }: MissionJson['team'][number], spot: Spot) =>
    findPath(mission, start, spot, waysOf({ kind: specialist, carrying: null })).length > 0
  const someone = (spot: Spot, only?: SpecialistKind) => json.team.some((who) => (!only || who.specialist === only) && reaches(who, spot))
  return [
    ...json.team.filter((who) => !reaches(who, goals[0]!)).map(({ specialist }) => `The ${specialist} cannot reach the extraction`),
    ...mission.links
      .filter(({ to }) => !someone(to))
      .map(({ kind, to }) => `The ${kind} at ${to.x}, ${to.y} leads to a place nobody can reach`),
    ...mission.airStations.flatMap((station, i) => (someone(station) ? [] : [`Nobody can reach air station ${i + 1}`])),
    ...json.objectives.flatMap((objective, i) => {
      if (objective.kind === 'quiet') return []
      const only = objective.kind === 'destroy' ? 'sapper' : undefined
      return spotsAround(mission, objective).some((spot) => someone(spot, only)) ? [] : [`Nobody can reach objective ${i + 1}`]
    }),
  ]
}

// Where someone can stand to deal with an objective.
export const spotsAround = (mission: Mission, objective: Exclude<ObjectiveJson, { kind: 'quiet' }>): Spot[] => {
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

const problemsOfAir = ({ levels, links }: MissionJson, mission: Mission): string[] => {
  const { airRooms } = mission
  if (!airRooms) return []
  const doors = levels.flatMap((each, level) =>
    each.doors.flatMap((door) => {
      const isOntoVacuum = doorSides(airRooms, level, segmentOf(door)).some(([a, b]) => !a !== !b)
      const name = `The door at ${door.from.join(', ')} of level ${level}`
      return isOntoVacuum ? [`${name} opens a room onto the vacuum: it takes an airlock`] : []
    }),
  )
  const passages = links.flatMap(({ kind, from, to }) => {
    const [a, b] = [compartmentAt(mission, from), compartmentAt(mission, to)]
    const name = `The ${kind} at ${from.x}, ${from.y} of level ${from.level}`
    if (kind === 'airlock') return a === b ? [`${name} must join a compartment to the vacuum or to another one`] : []
    return (a === null) === (b === null) ? [] : [`${name} opens a room onto the vacuum: it takes an airlock`]
  })
  return [...doors, ...passages]
}

const problemsOfSpace = ({ era, airless, air, airStations, links }: MissionJson): string[] => {
  if (era === '2350') return []
  return [
    ...(airless ? ['Only a mission of 2350 can be airless'] : []),
    ...(air !== undefined ? ['Only a mission of 2350 has an air supply'] : []),
    ...(airStations.length ? ['Only a mission of 2350 has air stations'] : []),
    ...(links.some(({ kind }) => kind === 'airlock') ? ['Only a mission of 2350 has airlocks'] : []),
  ]
}

const problemsOfEra = ({ era, faction, cameras, drones, vehicles }: MissionJson): string[] => [
  ...(era === '2350' && !faction ? ['A mission of 2350 needs a faction'] : []),
  ...(era !== '2350' && faction ? ['Only a mission of 2350 has a faction'] : []),
  ...(era === '1943' && cameras.length ? ['There are no cameras in 1943'] : []),
  ...(era !== '2020s' && era !== '2350' && drones.length ? ['There are only drones in the 2020s and 2350'] : []),
  ...vehicles.flatMap(({ model, crew }, i) => {
    const known = VEHICLES[model]
    if (!known) return [`Nobody patrols in a ${model}: choose among ${Object.keys(VEHICLES).join(', ')}`]
    if (!known.eras.includes(era)) return [`Vehicle ${i + 1}: there is no ${model} in ${era}`]
    return crew.length > known.seats.length
      ? [`Vehicle ${i + 1}: a ${model} has ${known.seats.length} seats for ${crew.length} people`]
      : []
  }),
]

const legsOf = (patrol: Spot[]): Segment[] =>
  patrol.length < 2 ? [] : patrol.map((stop, i) => ({ a: stop, b: patrol[(i + 1) % patrol.length]! }))

const isOnOneLevel = (patrol: Spot[]) => patrol.every(({ level }) => level === patrol[0]!.level)

// Vehicles drive straight, and turn on the spot at their stops.
const problemsOfVehicles = ({ vehicles }: MissionJson, mission: Mission): string[] =>
  vehicles.flatMap(({ model, patrol }, i) => {
    const name = `Vehicle ${i + 1}`
    if (!isOnOneLevel(patrol)) return [`${name} must stay on one level`]
    const { width, depth } = CATALOG.get(model)!
    const { barriers, floors, taken } = mission.levels[patrol[0]!.level]!
    const isClear = (segment: Segment, half: number) => barriers.every((each) => distanceBetween(each, segment) >= half + each.half)
    const stops = patrol.flatMap((stop, k) => {
      const fits = insideAny(floors, stop) && !insideAny(taken, stop) && isClear({ a: stop, b: stop }, depth / 2)
      return fits ? [] : [`${name} has no room to turn at stop ${k + 1}: a ${model} needs ${depth / 2} cells all around`]
    })
    const legs = legsOf(patrol).flatMap((leg, k) =>
      isClear(leg, width / 2 + 0.1) ? [] : [`Something is in the way of vehicle ${i + 1} after stop ${k + 1}`],
    )
    return stops.length ? stops : legs
  })

const problemsOfMachines = ({ cameras, drones }: MissionJson, { levels }: Mission): string[] => [
  ...cameras.flatMap((camera, i) => {
    const { barriers, floors } = levels[camera.level]!
    if (!insideAny(floors, camera)) return [`Camera ${i + 1} is outside the map`]
    // On the line of a wall, it would see on both sides.
    const isInWall = barriers.some((each) => each.kind === 'wall' && distanceToSegment(each, camera) < WALL_HALF)
    return isInWall ? [`Camera ${i + 1} is inside a wall: move it ${WALL_HALF * 2} cells to the side it watches`] : []
  }),
  ...drones.flatMap(({ patrol }, i) => {
    if (!isOnOneLevel(patrol)) return [`Drone ${i + 1} must stay on one level`]
    const above = levels.slice(patrol[0]!.level + 1).flatMap(({ floors }) => floors)
    const legs = patrol.length < 2 ? [{ a: patrol[0]!, b: patrol[0]! }] : legsOf(patrol)
    const isHit = legs.some(({ a, b }) =>
      above.some((points) => insidePolygon(points, a) || edgesOf(points).some((edge) => distanceBetween(edge, { a, b }) < 0.5)),
    )
    return isHit ? [`Drone ${i + 1} flies into the level above`] : []
  }),
]

const problemsOfWatch = (json: MissionJson, mission: Mission): string[] => [
  ...problemsOfVehicles(json, mission),
  ...problemsOfMachines(json, mission),
]

const isInFence = ({ rooms, walls }: LevelJson, door: LevelJson['doors'][number]) =>
  !runsAlong([...rooms.flatMap(({ shape }) => edgesOf(pointsOf(shape))), ...walls.map(segmentOf)], segmentOf(door))

const withLevels = (json: MissionJson, change: (level: LevelJson) => LevelJson): MissionJson => ({
  ...json,
  levels: json.levels.map(change),
})

// Everything that keeps a mission from being played, empty when it can be.
export const missionProblems = (json: MissionJson): string[] => {
  const kinds = json.team.map(({ specialist }) => specialist)
  const twice = new Set(kinds).size < kinds.length ? ['A specialist is in the team twice'] : []
  const crews = json.vehicles.reduce((sum, { crew }) => sum + crew.length, json.reinforcements?.count ?? 0)
  const guards = json.guards.reduce((sum, { followers }) => sum + 1 + followers, crews)
  const machines = json.cameras.length + json.drones.length
  const crowd = guards > MAX_GUARDS ? [`${guards} guards with the reinforcements, for at most ${MAX_GUARDS}`] : []
  const plan = [
    ...twice,
    ...crowd,
    ...(machines > MAX_MACHINES ? [`${machines} cameras and drones, for at most ${MAX_MACHINES}`] : []),
    ...problemsOfEra(json),
    ...problemsOfSpace(json),
    ...problemsOfShapes(json),
    ...problemsOfFurniture(json),
    ...problemsOfLevels(json),
    ...problemsOfLinks(json),
    ...problemsOfDoors(json),
    ...problemsOfTargets(json),
  ]
  if (plan.length) return plan
  // A sapper opens every fence to the team and a technician every lock; the guards still go around.
  const has = (kind: SpecialistKind) => json.team.some(({ specialist }) => specialist === kind)
  const unlocked = has('technician') ? withLevels(json, (level) => ({ ...level, doors: level.doors.map(({ from, to }) => ({ from, to })) })) : json // biome-ignore format: a choice
  const opened = has('sapper')
    ? withLevels(unlocked, (level) => ({ ...level, fences: [], doors: level.doors.filter((door) => !isInFence(level, door)) }))
    : unlocked
  const mission = compile(json)
  return [
    ...problemsOfAir(json, mission),
    ...problemsOfReach(json, compile(opened)),
    ...problemsOfGuards(json, mission),
    ...problemsOfWatch(json, mission),
  ]
}

export const parseMission = (data: unknown): MissionJson => {
  const json = missionSchema.parse(data)
  const problems = missionProblems(json)
  if (problems.length) throw new Error(`Mission ${json.id} cannot be played:\n${problems.join('\n')}`)
  return json
}
