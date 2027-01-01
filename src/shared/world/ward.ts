import { insidePolygon } from '../geometry/polygon'
import { type Mission, pointsOf } from '../mission/compile'
import type { SpecialistKind } from '../mission/schema'
import { advance, type Body, bodyAt, halt, near, sendTo, spotOf } from './body'
import { CRAWL_SPEED, RUN_SPEED, WALK_SPEED, WARD } from './rules'
import type { Specialist, Uniform } from './specialist'
import type { World } from './world'

export interface Ward extends Body {
  id: number
  group: number
  // Its place in the group.
  member: number
  condition: 'up' | 'dead'
  health: number
  // Standing in the zone of its objective, out of danger.
  safe: boolean
  // Scattered out of sight.
  gone: boolean
  crawling: boolean
  running: boolean
  repath: number
  // Read by whoever watches, as for a specialist.
  wet: false
  rose: false
  uniform: Uniform | null
}

export interface Escort {
  // Who the group follows, null while it waits.
  by: SpecialistKind | null
  // Whether anyone ever took it in charge: before that, no guard cares.
  taken: boolean
  tied: boolean
}

export const wardsOf = ({ wards }: Mission): Ward[] =>
  wards
    .flatMap(({ members }, group) => members.map((at, member) => ({ at, group, member })))
    .map(({ at, group, member }, id) => ({
      ...bodyAt(at),
      id,
      group,
      member,
      condition: 'up',
      health: WARD.health,
      safe: false,
      gone: false,
      crawling: false,
      running: false,
      repath: 0,
      wet: false,
      rose: false,
      uniform: null,
    }))

export const escortsOf = ({ wards }: Mission): Escort[] => wards.map(({ tied }) => ({ by: null, taken: false, tied }))

export const isExposed = ({ escorts }: World, { condition, safe, group }: Ward): boolean =>
  condition === 'up' && !safe && escorts[group]!.taken

// Those who can still be led somewhere.
export const isLeadable = ({ condition, safe }: Ward): boolean => condition === 'up' && !safe

export const isLedBy = ({ escorts }: Pick<World, 'escorts'>, kind: SpecialistKind): boolean => escorts.some(({ by }) => by === kind)

export const release = ({ escorts, wards }: World, kind: SpecialistKind): void => {
  for (const [group, escort] of escorts.entries()) {
    if (escort.by !== kind) continue
    escort.by = null
    for (const ward of wards) {
      if (ward.group !== group) continue
      halt(ward)
      ward.running = false
    }
  }
}

const speedOf = (ward: Ward, lag: number): number => {
  const pace = ward.running ? RUN_SPEED : ward.crawling ? CRAWL_SPEED : WALK_SPEED
  return lag > WARD.lagging && !ward.crawling ? pace * WARD.hurry : pace
}

const walk = (world: World, ward: Ward, ahead: Body, seconds: number): void => {
  const isClose = near(ward, ahead, WARD.gap)
  ward.repath -= seconds
  if (isClose) halt(ward)
  else if (ward.repath <= 0 && !ahead.climbed) {
    ward.repath = WARD.repath
    // Where they cannot go, they wait.
    if (!sendTo(world.mission, ward, spotOf(ahead))) halt(ward)
  }
  const lag = Math.hypot(ahead.x - ward.x, ahead.y - ward.y)
  const heading = advance(ward, speedOf(ward, lag), seconds, (link) => world.isBusy(link))
  if (heading !== null) ward.facing = heading
}

// Far enough apart for a group not to leave in file.
const SPREAD = 3

const scatter = ({ mission }: World, ward: Ward, size: number): void => {
  const { width, height } = mission
  const aside = (ward.member - (size - 1) / 2) * SPREAD
  const within = (value: number, limit: number) => Math.min(limit - 0.5, Math.max(0.5, value))
  const x = within(ward.x + aside, width)
  const y = within(ward.y + aside, height)
  const edges = [
    { away: ward.y, x, y: 0.5 },
    { away: height - ward.y, x, y: height - 0.5 },
    { away: ward.x, x: 0.5, y },
    { away: width - ward.x, x: width - 0.5, y },
  ]
  const [goal] = edges.sort((a, b) => a.away - b.away)
  ward.running = sendTo(mission, ward, { level: ward.level, x: goal!.x, y: goal!.y })
  ward.gone = !ward.running
}

const flee = (world: World, ward: Ward, seconds: number): void => {
  const heading = advance(ward, RUN_SPEED, seconds, (link) => world.isBusy(link))
  if (heading !== null) ward.facing = heading
  if (ward.legs.length) return
  ward.gone = true
  ward.running = false
  ward.moving = false
}

// Each group walks in file behind its escort, and copies their posture.
export const stepWards = (world: World, seconds: number): void => {
  for (const ward of world.wards) if (ward.safe && !ward.gone && ward.legs.length) flee(world, ward, seconds)
  for (const [group, escort] of world.escorts.entries()) {
    const leader: Specialist | undefined = world.specialists.find(({ kind }) => kind === escort.by)
    if (leader && leader.condition !== 'up') release(world, leader.kind)
    if (!leader || escort.by === null) continue
    let ahead: Body = leader
    for (const ward of world.wards) {
      if (ward.group !== group || !isLeadable(ward)) continue
      ward.crawling = leader.crawling && !leader.wet
      ward.running = leader.running
      walk(world, ward, ahead, seconds)
      ahead = ward
    }
  }
}

// A group is not left somewhere safe before it has been everywhere it has to pass.
const hasStopsLeft = ({ mission, done }: World, group: number): boolean =>
  mission.objectives.some(
    (objective, i) => objective.kind === 'escort' && objective.passing && !objective.optional && objective.group === group && !done[i],
  )

// Marks those who reached the zone of their objective.
export const settleWards = (world: World): void => {
  world.mission.objectives.forEach((objective, i) => {
    if (objective.kind !== 'escort') return
    const points = pointsOf(objective.shape)
    const group = world.wards.filter((ward) => ward.group === objective.group)
    const isThere = (ward: Ward) => isExposed(world, ward) && !ward.climbed && ward.level === objective.level && insidePolygon(points, ward)
    if (objective.passing) {
      if (group.filter(isThere).length >= (objective.minimum ?? group.length)) world.done[i] = true
      return
    }
    if (hasStopsLeft(world, objective.group)) return
    for (const ward of group) {
      if (!isThere(ward)) continue
      ward.safe = true
      halt(ward)
      ward.running = false
      if (objective.scatter) scatter(world, ward, group.length)
    }
    if (group.filter(({ safe }) => safe).length >= (objective.minimum ?? group.length)) world.done[i] = true
  })
}

// Whether a required group can no longer be brought home.
export const isEscortLost = ({ mission, wards, done }: World): boolean =>
  mission.objectives.some((objective, i) => {
    if (objective.kind !== 'escort' || objective.optional || done[i]) return false
    const group = wards.filter((ward) => ward.group === objective.group)
    return group.filter(({ condition }) => condition === 'up').length < (objective.minimum ?? group.length)
  })
