import { distance, insideAny, insidePolygon, polygonProblem } from '../geometry/polygon'
import { distanceBetween, distanceToSegment, edgesOf, lerp, runsAlong, type Segment } from '../geometry/segment'
import { canWalkStraight, findPath } from '../space/path'
import { canSee } from '../space/sight'
import { isRestricted } from '../world/crowd'
import { ARM_REACH, TAKE_REACH } from '../world/rules'
import { chestAt, waysOf } from '../world/specialist'
import { CATALOG } from './catalog'
import {
  compartmentAt,
  compile,
  doorSides,
  fits,
  footprintOf,
  isInSpace,
  isInVacuum,
  type Mission,
  needsSuit,
  pointsOf,
  segmentOf,
  WALL_HALF,
  withBlown,
} from './compile'
import { isTimed } from './events'
import {
  type LevelJson,
  MAX_GUARDS,
  MAX_MACHINES,
  MAX_PASSERS,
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
    ...json.objectives.flatMap((each, i): [string, ShapeJson][] =>
      each.kind === 'reach' || each.kind === 'escort' ? [[`Objective ${i + 1}`, each.shape]] : [],
    ),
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
    const { needs } = objective
    if (needs !== undefined && json.objectives[needs]?.kind !== 'take') return ['A charge can only need an objective which is taken']
    return json.team.some(({ specialist }) => specialist === 'sapper') || objective.optional
      ? []
      : ['Only a sapper can destroy a target, and there is none']
  })

const problemsOfBlownWalls = (json: MissionJson): string[] =>
  json.objectives.flatMap((objective, i) => {
    if (objective.kind !== 'destroy' || !objective.opens || !CATALOG.has(objective.target.model)) return []
    const { target } = objective
    const name = `The wall opened by objective ${i + 1}`
    const opening = segmentOf(objective.opens)
    if (distance(opening.a, opening.b) < MIN_DOOR) return [`${name} is narrower than a cell`]
    const { rooms, walls } = json.levels[target.level]!
    if (!runsAlong([...rooms.flatMap(({ shape }) => edgesOf(pointsOf(shape))), ...walls.map(segmentOf)], opening))
      return [`${name} runs along no wall`]
    return insidePolygon(footprintOf(target), lerp(opening.a, opening.b, 0.5)) ? [] : [`${name} is not under its target`]
  })

const problemsOfWards = ({ wards = [], objectives, airless, links }: MissionJson): string[] => {
  if (!wards.length && !objectives.some(({ kind }) => kind === 'escort')) return []
  const groups = objectives.flatMap((each) => (each.kind === 'escort' ? [each.group] : []))
  return [
    ...(airless || links.some(({ kind }) => kind === 'airlock') ? ['Wards cannot be held in a mission with a vacuum'] : []),
    ...wards.flatMap((_, i) => (groups.includes(i) ? [] : [`No objective escorts ward group ${i + 1}`])),
    ...objectives.flatMap((each, i) => {
      if (each.kind !== 'escort') return []
      const group = wards[each.group]
      if (!group) return [`Objective ${i + 1} escorts a ward group which does not exist`]
      return (each.minimum ?? 0) > group.members.length ? [`Objective ${i + 1} asks for more wards than the group holds`] : []
    }),
  ]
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
    ...json.guards.flatMap(({ patrol }, i) => patrol.map((stop, k): [string, Spot] => [`Stop ${k + 1} of guard ${i + 1}`, stop])),
    ...json.vehicles.flatMap(({ patrol }, i) => patrol.map((stop, k): [string, Spot] => [`Stop ${k + 1} of vehicle ${i + 1}`, stop])),
    ...json.drones.flatMap(({ patrol }, i) => patrol.map((stop, k): [string, Spot] => [`Stop ${k + 1} of drone ${i + 1}`, stop])),
    ...(json.crowds ?? []).flatMap(({ route }, i) => route.map((stop, k): [string, Spot] => [`Stop ${k + 1} of crowd ${i + 1}`, stop])),
    ...json.cameras.map((camera, i): [string, Spot] => [`Camera ${i + 1}`, camera]),
    ...json.alarms.map((alarm, i): [string, Spot] => [`Alarm ${i + 1}`, alarm]),
    ...json.airStations.map((station, i): [string, Spot] => [`Air station ${i + 1}`, station]),
    ...json.panels.map((panel, i): [string, { level: number }] => [`Panel ${i + 1}`, panel]),
    ...(json.reinforcements ? [['The entry of the reinforcements', json.reinforcements.entry] as [string, Spot]] : []),
    ['The extraction', json.extraction],
    ...json.restricted.map((zone, i): [string, { level: number }] => [`Restricted zone ${i + 1}`, zone]),
    ...(json.wards ?? []).flatMap(({ members }, i) => members.map((at, k): [string, Spot] => [`Ward ${k + 1} of group ${i + 1}`, at])),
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

const problemsOfPanelReach = (json: MissionJson, mission: Mission, someone: (spot: Spot, only: SpecialistKind) => boolean): string[] => {
  if (!mission.panels.length) return []
  if (!json.team.some(({ specialist }) => specialist === 'sapper')) return ['Only a sapper can breach a panel, and there is none']
  return mission.panels.flatMap(({ level, opening }, i) => {
    const isReached = Array.from({ length: mission.columns * mission.rows }, (_, node) => node)
      .filter((node) => mission.levels[level]!.free[node])
      .map((node) => ({ level, x: (node % mission.columns) / 2, y: Math.floor(node / mission.columns) / 2 }))
      .some((spot) => distanceToSegment(opening, spot) <= ARM_REACH && someone(spot, 'sapper'))
    return isReached ? [] : [`Nobody can reach panel ${i + 1}`]
  })
}

// A charge cannot be laid from behind the wall it opens.
const problemsOfLaying = (json: MissionJson, mission: Mission): string[] => {
  const sapper = json.team.find(({ specialist }) => specialist === 'sapper')
  return json.objectives.flatMap((objective, i) => {
    if (!sapper || objective.kind !== 'destroy' || !objective.opens) return []
    const others = json.objectives.reduce((opened, _, k) => (k === i ? opened : withBlown(opened, k)), mission)
    const isReached = spotsAround(others, objective).some((spot) => findPath(others, sapper.start, spot).length > 0)
    return isReached ? [] : [`Nobody can reach objective ${i + 1} before its wall is open`]
  })
}

const problemsOfReach = (json: MissionJson, mission: Mission): string[] => {
  const stands = ({ level, x, y }: Spot) => fits(mission.levels[level]!, { x, y })
  // An airlock may open onto open space, which only swimmers reach.
  const opens = (spot: Spot) => stands(spot) || (isInSpace(mission, spot) && fits(mission.levels[spot.level]!, spot, true))
  const starts = json.team.filter(({ start }) => !stands(start)).map(({ specialist }) => `The ${specialist} does not fit at their start`)
  const links = mission.links.flatMap(({ kind, from, to }, i) =>
    (kind === 'airlock' ? opens(from) && opens(to) : stands(from) && stands(to)) ? [] : [`An end of ${kind} ${i + 1} is blocked`],
  )
  const stations = mission.airStations.flatMap((station, i) => (stands(station) ? [] : [`Air station ${i + 1} is blocked`]))
  const wards = mission.wards.flatMap(({ members }, i) =>
    members.flatMap((at, k) => (stands(at) ? [] : [`Ward ${k + 1} of group ${i + 1} is blocked`])),
  )
  if (starts.length || links.length || stations.length || wards.length) return [...starts, ...links, ...stations, ...wards]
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
    ...problemsOfPanelReach(json, mission, someone),
    ...json.objectives.flatMap((objective, i) => {
      if (objective.kind === 'quiet') return []
      if (objective.kind === 'escort') {
        // Wards neither climb nor swim.
        const zone = spotsAround(mission, objective)
        const isLed = mission.wards[objective.group]!.members.every((at) => zone.some((spot) => findPath(mission, at, spot).length > 0))
        return isLed ? [] : [`The wards of objective ${i + 1} cannot walk to their zone`]
      }
      const only = objective.kind === 'destroy' ? 'sapper' : undefined
      return spotsAround(mission, objective).some((spot) => someone(spot, only)) ? [] : [`Nobody can reach objective ${i + 1}`]
    }),
  ]
}

// Where someone can stand to deal with an objective.
export const spotsAround = (mission: Mission, objective: Exclude<ObjectiveJson, { kind: 'quiet' }>): Spot[] => {
  const { level } = objective.kind === 'take' ? objective.at : objective.kind === 'destroy' ? objective.target : objective
  const points = Array.from({ length: mission.columns * mission.rows }, (_, i) => i)
    .filter((i) => mission.levels[level]!.free[i])
    .map((i) => ({ level, x: (i % mission.columns) / 2, y: Math.floor(i / mission.columns) / 2 }))
  if (objective.kind === 'reach' || objective.kind === 'escort')
    return points.filter((point) => insidePolygon(pointsOf(objective.shape), point)).slice(0, 3)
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
    const suit = needsSuit(mission, patrol)
    return patrol.flatMap((stop, k) => {
      const next = (k + 1) % patrol.length
      if (findPath(mission, stop, patrol[next]!, { suit }).length) return []
      const problem = `Guard ${i + 1} cannot walk from stop ${k + 1} to stop ${next + 1}`
      return findPath(mission, stop, patrol[next]!).length ? [`${problem} without going into the vacuum`] : [problem]
    })
  })
  const alarms = json.alarms.flatMap((alarm, i) => (stands(alarm) ? [] : [`Alarm ${i + 1} is blocked`]))
  const { reinforcements } = json
  if (!reinforcements) return [...patrols, ...alarms]
  const isCalled = json.events?.some(({ effects }) => effects.some(({ kind }) => kind === 'reinforcements'))
  if (!json.alarms.length && !isCalled) return [...patrols, 'Reinforcements need an alarm to call them']
  if (!stands(reinforcements.entry)) return [...patrols, ...alarms, 'The entry of the reinforcements is blocked']
  const cutOff = json.alarms.flatMap((alarm, i) =>
    findPath(mission, reinforcements.entry, alarm).length ? [] : [`The reinforcements cannot reach alarm ${i + 1}`],
  )
  return [...patrols, ...alarms, ...(alarms.length ? [] : cutOff)]
}

const problemsOfSpaceRooms = (mission: Mission): string[] =>
  mission.levels.flatMap(({ index, wet, swim }) => {
    const isInRoom = wet.some((isWet, node) => {
      const spot = { level: index, x: (node % mission.columns) / 2, y: Math.floor(node / mission.columns) / 2 }
      return !!isWet && !!swim[node] && isInSpace(mission, spot) && !isInVacuum(mission, spot)
    })
    return isInRoom ? [`Open space of level ${index} reaches into a room`] : []
  })

const problemsOfAir = (json: MissionJson, mission: Mission): string[] => {
  const { levels, links } = json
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
  return [...doors, ...passages, ...problemsOfSpaceRooms(mission), ...problemsOfPanels(json, mission)]
}

const problemsOfPanels = ({ levels, panels }: MissionJson, mission: Mission): string[] =>
  panels.flatMap((panel, i) => {
    const { level, from } = panel
    const name = `The panel at ${from.join(', ')} of level ${level}`
    const opening = segmentOf(panel)
    if (Math.hypot(opening.b.x - opening.a.x, opening.b.y - opening.a.y) < MIN_DOOR) return [`${name} is narrower than a cell`]
    const walls = levels[level]!.rooms.flatMap(({ shape }) => edgesOf(pointsOf(shape)))
    const isHull = doorSides(mission.airRooms!, level, opening).every(([a, b]) => !a !== !b)
    if (!isHull || !runsAlong(walls, opening)) return [`${name} is not on a hull between a compartment and the vacuum`]
    const { inside } = mission.panels[i]!
    const middle = lerp(opening.a, opening.b, 0.5)
    const outside = { x: 2 * middle.x - inside.x, y: 2 * middle.y - inside.y }
    return insideAny(mission.levels[level]!.floors, outside) ? [] : [`${name} opens onto no floor`]
  })

// Open space is where there is no air, and no ground: outside the rooms of an airless mission, painted over it.
const problemsOfOpenSpace = ({ airless, era, ground, levels }: MissionJson): string[] => {
  const painted = levels.some(({ surfaces }) => surfaces.some(({ kind }) => kind === 'space'))
  return [
    ...(painted && !(era === '2350' && airless) ? ['Only an airless mission of 2350 has open space'] : []),
    ...(ground === 'space' || levels.some(({ rooms }) => rooms.some(({ floor }) => floor === 'space'))
      ? ['Open space is only painted as a surface, neither as the ground nor as the floor of a room']
      : []),
  ]
}

const problemsOfSpace = ({ era, airless, air, airStations, panels, links }: MissionJson): string[] => {
  if (era === '2350') return panels.length && !airless ? ['Only an airless mission has hull panels'] : []
  return [
    ...(airless ? ['Only a mission of 2350 can be airless'] : []),
    ...(air !== undefined ? ['Only a mission of 2350 has an air supply'] : []),
    ...(airStations.length ? ['Only a mission of 2350 has air stations'] : []),
    ...(panels.length ? ['Only a mission of 2350 has hull panels'] : []),
    ...(links.some(({ kind }) => kind === 'airlock') ? ['Only a mission of 2350 has airlocks'] : []),
  ]
}

const problemsOfEra = ({ era, faction, cameras, drones, vehicles }: MissionJson): string[] => [
  ...(era === '2350' && !faction ? ['A mission of 2350 needs a faction'] : []),
  ...(era !== '2350' && faction ? ['Only a mission of 2350 has a faction'] : []),
  ...(era === '1943' && cameras.length ? ['There are no cameras in 1943'] : []),
  ...(era !== '2020s' && era !== '2350' && drones.length ? ['There are only drones in the 2020s and 2350'] : []),
  ...vehicles.flatMap(({ model, crew, convoy }, i) => {
    const known = VEHICLES[model]
    if (!known) return [`Nobody patrols in a ${model}: choose among ${Object.keys(VEHICLES).join(', ')}`]
    if (!known.eras.includes(era)) return [`Vehicle ${i + 1}: there is no ${model} in ${era}`]
    if (!crew.length && !convoy) return [`Vehicle ${i + 1} has no driver`]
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
  vehicles.flatMap(({ model, patrol, convoy }, i) => {
    const name = `Vehicle ${i + 1}`
    if (!isOnOneLevel(patrol)) return [`${name} must stay on one level`]
    const { width, depth } = CATALOG.get(model)!
    const { barriers, floors, taken } = mission.levels[patrol[0]!.level]!
    const isClear = (segment: Segment, half: number) => barriers.every((each) => distanceBetween(each, segment) >= half + each.half)
    // A convoy drives its way once and never turns.
    const stops = (convoy ? [] : patrol).flatMap((stop, k) => {
      const fits = insideAny(floors, stop) && !insideAny(taken, stop) && isClear({ a: stop, b: stop }, depth / 2)
      return fits ? [] : [`${name} has no room to turn at stop ${k + 1}: a ${model} needs ${depth / 2} cells all around`]
    })
    const legs = (convoy ? legsOf(patrol).slice(0, -1) : legsOf(patrol)).flatMap((leg, k) =>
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

const CROWD_SAMPLE = 0.25

const problemsOfCrowds = ({ crowds = [] }: MissionJson, mission: Mission): string[] => {
  const passers = crowds.reduce((sum, { members }) => sum + members, 0)
  if (passers > MAX_PASSERS) return [`${passers} passers-by, for at most ${MAX_PASSERS}`]
  return crowds.flatMap(({ route, members, gap }, i) => {
    const name = `Crowd ${i + 1}`
    if (!isOnOneLevel(route)) return [`${name} must stay on one level`]
    const { level } = route[0]!
    const blocked = route.flatMap((stop, k) => (fits(mission.levels[level]!, stop) ? [] : [`Stop ${k + 1} of crowd ${i + 1} is blocked`]))
    if (blocked.length) return blocked
    const legs = legsOf(route)
    if (legs.reduce((sum, { a, b }) => sum + distance(a, b), 0) < members * gap) return [`${name} is too long for its route`]
    return legs.flatMap(({ a, b }, k) => {
      const count = Math.max(1, Math.ceil(distance(a, b) / CROWD_SAMPLE))
      const points = Array.from({ length: count + 1 }, (_, n) => ({ level, ...lerp(a, b, n / count) }))
      if (!canWalkStraight(mission, level, a, b)) return [`Something is in the way of crowd ${i + 1} after stop ${k + 1}`]
      return points.some((point) => isRestricted(mission, point)) ? [`${name} enters a restricted zone after stop ${k + 1}`] : []
    })
  })
}

const problemsOfStrollers = ({ strollers = [] }: MissionJson, mission: Mission): string[] =>
  strollers.flatMap(({ route }, i) => {
    const name = `Strollers ${i + 1}`
    if (!isOnOneLevel(route)) return [`${name} must stay on one level`]
    const { level } = route[0]!
    return legsOf(route).flatMap(({ a, b }, k) =>
      canWalkStraight(mission, level, a, b) ? [] : [`Something is in the way of ${name} after stop ${k + 1}`],
    )
  })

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
const eventProblems = ({ events = [], objectives, levels, vehicles, guards }: MissionJson): string[] => {
  const revealed = events.flatMap(({ effects }) => effects.flatMap((each) => (each.kind === 'objective' ? [each.objective] : [])))
  const named = events.flatMap(({ trigger }) => (trigger.kind === 'objective' || trigger.kind === 'laid' ? [trigger.objective] : []))
  const due = events.flatMap(({ effects }) => effects.flatMap((each) => (each.kind === 'deadline' ? [each.objective] : [])))
  const called = events.flatMap(({ effects }) => effects.flatMap((each) => (each.kind === 'convoy' ? [each.vehicle] : [])))
  const isHeld = (i: number) => {
    const objective = objectives[i]
    return objective?.kind === 'destroy' && !!objective.detonator
  }
  const fused = events.flatMap(({ effects }) => effects.flatMap((each) => (each.kind === 'fuse' ? [each.objective] : [])))
  const watched = events.flatMap(({ trigger }) => (trigger.kind === 'guard' ? [trigger.guard] : []))
  const masters = guards.reduce((sum, { followers }) => sum + 1 + followers, 0)
  const locks = levels.flatMap(({ doors }) => doors.filter(({ locked }) => locked)).length
  return [
    ...[...revealed, ...named, ...due, ...fused]
      .filter((i) => !objectives[i])
      .map((i) => `An event names objective ${i}, which does not exist`),
    ...called.filter((i) => !vehicles[i]?.convoy).map((i) => `An event brings in vehicle ${i}, which is not a convoy`),
    ...vehicles.flatMap(({ convoy }, i) => (convoy && !called.includes(i) ? [`Convoy ${i + 1} never comes in`] : [])),
    ...events.flatMap(({ trigger }) =>
      trigger.kind === 'laid' && !isHeld(trigger.objective) && !isTimed(events, trigger.objective)
        ? ['Only a detonator or timed charge can be laid']
        : [],
    ),
    ...fused.flatMap((i) =>
      objectives[i] && (objectives[i].kind !== 'destroy' || isHeld(i))
        ? [`A fuse needs objective ${i + 1} to be destroyed, without a detonator`]
        : [],
    ),
    ...watched.filter((guard) => guard >= masters).map((guard) => `An event watches guard ${guard}, who does not exist`),
    ...(objectives.some((_, i) => isHeld(i)) && !called.length ? ['A detonator needs a convoy to blow'] : []),
    ...objectives.flatMap(({ hidden }, i) => (hidden && !revealed.includes(i) ? [`Objective ${i + 1} is never revealed`] : [])),
    ...events
      .flatMap(({ effects }) => effects)
      .flatMap((each) => (each.kind === 'rearm' && (each.lock ?? 0) >= Math.max(1, locks) ? ['An event rearms a missing lock'] : [])),
  ]
}

const problemsOfDogs = ({ dogs = [], guards }: MissionJson): string[] => {
  const masters = guards.reduce((sum, { followers }) => sum + 1 + followers, 0)
  return dogs.flatMap(({ master }, i) => (master < masters ? [] : [`Dog ${i + 1} has a missing master`]))
}

export const missionProblems = (json: MissionJson): string[] => {
  const kinds = json.team.map(({ specialist }) => specialist)
  const twice = new Set(kinds).size < kinds.length ? ['A specialist is in the team twice'] : []
  const crews = json.vehicles.reduce((sum, { crew }) => sum + crew.length, json.reinforcements?.count ?? 0)
  const guards = json.guards.reduce((sum, { followers }) => sum + 1 + followers, crews)
  const machines = json.cameras.length + json.drones.length
  const most = json.maxGuards ?? MAX_GUARDS
  const crowd = guards > most ? [`${guards} guards with the reinforcements, for at most ${most}`] : []
  const plan = [
    ...twice,
    ...crowd,
    ...(machines > MAX_MACHINES ? [`${machines} cameras and drones, for at most ${MAX_MACHINES}`] : []),
    ...problemsOfEra(json),
    ...problemsOfSpace(json),
    ...problemsOfOpenSpace(json),
    ...problemsOfShapes(json),
    ...problemsOfFurniture(json),
    ...problemsOfLevels(json),
    ...problemsOfLinks(json),
    ...problemsOfDoors(json),
    ...problemsOfTargets(json),
    ...problemsOfDogs(json),
    ...problemsOfWards(json),
    ...eventProblems(json),
  ]
  if (plan.length) return plan
  const walls = problemsOfBlownWalls(json)
  if (walls.length) return walls
  // A sapper opens every fence to the team and a technician every lock; the guards still go around.
  const has = (kind: SpecialistKind) => json.team.some(({ specialist }) => specialist === kind)
  const unlocked = has('technician') ? withLevels(json, (level) => ({ ...level, doors: level.doors.map(({ from, to }) => ({ from, to })) })) : json // biome-ignore format: a choice
  const opened = has('sapper')
    ? withLevels(unlocked, (level) => ({ ...level, fences: [], doors: level.doors.filter((door) => !isInFence(level, door)) }))
    : unlocked
  const mission = compile(json)
  const cleared = compile(opened)
  return [
    ...problemsOfAir(json, mission),
    ...problemsOfReach(
      json,
      json.objectives.reduce((blown, _, i) => withBlown(blown, i), cleared),
    ),
    ...problemsOfLaying(json, cleared),
    ...problemsOfGuards(json, mission),
    ...problemsOfWatch(json, mission),
    ...problemsOfCrowds(json, mission),
    ...problemsOfStrollers(json, mission),
  ]
}

export const parseMission = (data: unknown): MissionJson => {
  const json = missionSchema.parse(data)
  const problems = missionProblems(json)
  if (problems.length) throw new Error(`Mission ${json.id} cannot be played:\n${problems.join('\n')}`)
  return json
}
