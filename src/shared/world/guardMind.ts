import { angleGap, angleTo, radians } from '../geometry/angle'
import { distance, insidePolygon } from '../geometry/polygon'
import { airlocksOf, carries, isInVacuum, sameSide } from '../mission/compile'
import type { Spot } from '../mission/schema'
import { findPath, groundNear, isInWater, nearestFree } from '../space/path'
import { canSee } from '../space/sight'
import { advance, approach, bodyAt, halt, inAirlock, near, sendTo, spotOf } from './body'
import { isBlended, isWardBlended } from './crowd'
import { stepDog } from './dog'
import { type Guard, guardEye, isDog, TOUCHING, zoneOf } from './guard'
import {
  ALARM_REACH,
  CLOSE,
  CRY_SECONDS,
  DETECTION_SECONDS,
  FORGET_SECONDS,
  GUARD_FIRE,
  GUARD_SPEED,
  HOLOGRAM,
  LOOK_SECONDS,
  LOST_SECONDS,
  NOISE,
  OFFICER_EXPOSES,
  SEARCH_RADIUS,
  SEARCH_SECONDS,
  STONE,
  SUSPICION_AT,
  TALK_SECONDS,
  UNTIE,
  VACUUM,
  WEARY_SECONDS,
} from './rules'
import { chestOf, isLow, isUnderWater, type Specialist } from './specialist'
import { doorOf, stepOff } from './vehicle'
import { isExposed, type Ward } from './ward'
import type { World } from './world'

const TURN = { calm: 4, suspicion: 5, alert: 8, search: 7 }
const REPATH_SECONDS = 0.5
const FOLLOW_GAP = 1.2

export const turnTo = (guard: Guard, angle: number, seconds: number) => {
  const gap = angleGap(angle, guard.facing)
  guard.facing += Math.sign(gap) * Math.min(Math.abs(gap), TURN[guard.state] * seconds)
  return Math.abs(gap)
}

export const go = (world: World, guard: Guard, seconds: number): boolean => {
  const heading = advance(guard, GUARD_SPEED[guard.state], seconds, (link) => world.isBusy(link))
  if (heading !== null) turnTo(guard, heading, seconds)
  return !guard.legs.length
}

export const startSearch = (world: World, guard: Guard, focus: Spot): void => {
  stepOff(world, guard)
  guard.state = 'search'
  guard.errand = null
  guard.timer = SEARCH_SECONDS
  guard.focus = spotOf(focus)
  const ground = groundNear(world.mission, focus)
  // Nobody searches the water: they look around on the bank.
  if (isInWater(world.mission, focus)) guard.focus = ground
  if (!approach(world.mission, guard, ground)) halt(guard)
}

// Not a noise: neither walls nor the vacuum stop it.
const radio = (world: World, caller: Guard): void => {
  if (!caller.suit || caller.condition !== 'up') return
  for (const guard of world.guards) {
    if (guard === caller || guard.machine || isDog(guard) || guard.condition !== 'up' || guard.state === 'alert') continue
    if (Math.hypot(distance(guard, caller), guard.z - caller.z) <= VACUUM.radio) startSearch(world, guard, caller.focus)
  }
}

export const raise = (world: World, guard: Guard, focus: Spot): void => {
  guard.focus = spotOf(focus)
  if (guard.state === 'alert') return
  world.alerts++
  guard.state = 'alert'
  guard.unseen = 0
  guard.reload = GUARD_FIRE.seconds
  guard.repath = 0
  guard.errand = null
  halt(guard)
  stepOff(world, guard)
  radio(world, guard)
}

// A stone draws the eyes of a guard, not their steps.
export const glance = (guard: Guard, at: Spot): void => {
  if (guard.condition !== 'up' || guard.state !== 'calm' || guard.weary > 0 || guard.machine || guard.ride?.aboard) return
  guard.glance = { at: spotOf(at), left: STONE.seconds }
}

const resume = (world: World, guard: Guard): void => {
  guard.state = 'calm'
  guard.wait = 0
  guard.repath = 0
  if (guard.ride) return halt(guard)
  if (!approach(world.mission, guard, guard.patrol[guard.stop]!)) halt(guard)
}

// A noise draws whoever hears it, except a guard who already has someone in front of them.
export const hear = (world: World, guard: Guard, at: Spot): void => {
  if (guard.condition !== 'up' || guard.state === 'alert' || guard.machine || isDog(guard) || inAirlock(guard)) return
  const known = guard.state !== 'calm' && guard.legs.length > 0 && near(guard.focus, at, 1.5)
  guard.timer = Math.max(guard.timer, LOOK_SECONDS)
  if (known) return
  guard.focus = spotOf(at)
  if (guard.state === 'calm') guard.state = 'suspicion'
  // From a vehicle, they stop and look.
  if (guard.ride?.aboard) return
  if (!approach(world.mission, guard, nearestFree(world.mission, at) ?? at)) halt(guard)
}

// Someone upright right beside a guard is heard, wherever the guard looks. A last leap to act is too quick for that.
export const hearSteps = (world: World, who: Specialist | Ward): void => {
  if (!who.moving || who.running || isLow(who) || who.rose || who.climbed) return
  const isQuiet =
    'kind' in who
      ? (who.uniform && !isGivenAway(world, who)) || isBlended(world.mission, who, world.time)
      : isWardBlended(world.mission, who, world.time)
  if (isQuiet) return
  const heard = world.guards.filter(
    (guard) =>
      guard.condition === 'up' &&
      guard.state !== 'alert' &&
      !guard.machine &&
      !isDog(guard) &&
      !guard.ride?.aboard &&
      !inAirlock(guard) &&
      carries(world.mission, who, guard) &&
      guard.level === who.level &&
      distance(guard, who) <= NOISE.walk &&
      canSee(world.mission, guardEye(guard), chestOf(who, false)),
  )
  if (!heard.length) return
  world.noises.push({ ...spotOf(who), z: who.z, radius: NOISE.walk, age: 0 })
  for (const guard of heard) hear(world, guard, who)
}

const isGivenAway = (world: World, who: Specialist): boolean => {
  if (who.carrying !== null || who.armedFor > 0) return true
  if (who.suitlessUniform && isInVacuum(world.mission, who)) return true
  if ((who.order?.do === 'uniform' || who.order?.do === 'loot') && who.worked > 0) return true
  if (who.uniform === 'officer') return false
  return world.mission.restricted.some(({ level, points }) => level === who.level && insidePolygon(points, who))
}

const isCloseOfficer = (guard: Guard, who: Specialist | Ward): boolean =>
  guard.kind === 'officer' && distance(guard, who) <= OFFICER_EXPOSES.reach

// From 0 to 1, how close a guard is to seeing through the uniform or the cover of someone in front of them.
export const doubtOf = (world: World, guard: Guard): number => {
  if (guard.condition !== 'up') return 0
  const doubted = world.specialists.filter(
    (who) => who.exposure > 0 && isCloseOfficer(guard, who) && zoneOf(world.mission, guard, who, isLow(who), feltFrom(guard, who)) !== null,
  )
  return Math.max(0, ...doubted.map(({ exposure }) => exposure))
}

// Whether a guard who sees a specialist takes them for one of their own, or loses them among passers-by, which nobody in alert does.
// Up close, an officer comes to doubt it.
const isFooled = (world: World, guard: Guard, who: Specialist, seconds: number): boolean => {
  // A dog goes by scent.
  if (isDog(guard)) return false
  const isDisguised = !!who.uniform && !isGivenAway(world, who)
  if (!isDisguised && (guard.state === 'alert' || !isBlended(world.mission, who, world.time))) return false
  if (!isCloseOfficer(guard, who)) return true
  who.exposure += seconds * (1 / OFFICER_EXPOSES.seconds + 1 / FORGET_SECONDS)
  if (who.exposure < 1) return true
  world.expose(who)
  raise(world, guard, who)
  return false
}

// As for a specialist, but an officer close by knows a ward at once.
const isLostInCrowd = (world: World, guard: Guard, ward: Ward): boolean =>
  !isDog(guard) && guard.state !== 'alert' && !isCloseOfficer(guard, ward) && isWardBlended(world.mission, ward, world.time)

// How far a guard notices someone without looking at them.
const feltFrom = (guard: Guard, who: Specialist | Ward): number =>
  who.moving && !isLow(who) && !who.rose && Math.abs(guard.z - who.z) < 1 ? CLOSE : TOUCHING

// Whether a guard has someone in front of them and is recognising them, or coming to doubt them.
export const perceives = (world: World, guard: Guard, who: Specialist): boolean => {
  if (guard.condition !== 'up' || guard.hacked || guard.blind > 0) return false
  if (who.condition !== 'up' || who.waiting || isUnderWater(who) || inAirlock(who)) return false
  if (guard.detection <= 0 && doubtOf(world, guard) <= 0) return false
  const zone = zoneOf(world.mission, guard, who, isLow(who), feltFrom(guard, who))
  return zone === 'near' || (zone === 'far' && !isLow(who))
}

export const closestSeen = (world: World, guard: Guard, seconds: number) => {
  let seen: { target: Specialist | Ward; zone: 'near' | 'far'; gap: number } | null = null
  for (const target of world.specialists) {
    if (target.condition !== 'up' || target.waiting || isUnderWater(target) || inAirlock(target)) continue
    const zone = zoneOf(world.mission, guard, target, isLow(target), feltFrom(guard, target))
    if (!zone || (zone === 'far' && isLow(target)) || isFooled(world, guard, target, seconds)) continue
    const gap = distance(guard, target)
    if (!seen || gap < seen.gap) seen = { target, zone, gap }
  }
  // Wards only draw attention with no specialist in sight.
  if (seen) return seen
  for (const target of world.wards) {
    if (!isExposed(world, target)) continue
    const zone = zoneOf(world.mission, guard, target, isLow(target), feltFrom(guard, target))
    if (!zone || (zone === 'far' && isLow(target)) || isLostInCrowd(world, guard, target)) continue
    const gap = distance(guard, target)
    if (!seen || gap < seen.gap) seen = { target, zone, gap }
  }
  return seen
}

export const noticeBodies = (world: World, guard: Guard): void => {
  for (const body of world.guards) {
    if (body === guard || body.machine || body.condition === 'up' || body.found || body.carried) continue
    if (!zoneOf(world.mission, guard, body, true)) continue
    body.found = true
    const busy = guard.state === 'alert'
    if (busy) continue
    raise(world, guard, body)
    guard.unseen = LOST_SECONDS
  }
}

const runToAlarm = (world: World, guard: Guard): boolean => {
  if (world.alarmLeft > 0 || world.guards.some(({ errand, condition }) => errand !== null && condition === 'up')) return false
  const [closest] = world.mission.alarms
    .map((alarm, index) => ({ alarm, index, gap: distance(guard, alarm) }))
    .filter(({ gap, index }) => gap <= ALARM_REACH && !world.deadAlarms.some(({ alarm, known }) => known && alarm === index))
    .sort((a, b) => a.gap - b.gap)
  if (!closest || !(near(guard, closest.alarm, 0.1) || sendTo(world.mission, guard, closest.alarm, { suit: guard.suit }))) return false
  guard.errand = closest.index
  return true
}

const fight = (world: World, guard: Guard, target: Specialist | Ward, seconds: number): void => {
  guard.unseen = 0
  guard.errand = null
  guard.repath -= seconds
  const close = distance(guard, target) <= GUARD_FIRE.range
  if (close) halt(guard)
  else if (guard.repath <= 0) {
    guard.repath = REPATH_SECONDS
    approach(world.mission, guard, groundNear(world.mission, target))
  }
  advance(guard, GUARD_SPEED.alert, seconds, (link) => world.isBusy(link))
  const aimed = turnTo(guard, angleTo(guard, target), seconds) < 0.3
  guard.reload -= seconds
  if (!close || !aimed || guard.climbed || guard.reload > 0) return
  guard.reload = GUARD_FIRE.seconds
  if ('kind' in target) world.hurt(target, GUARD_FIRE.damage)
  else world.hurtWard(target, GUARD_FIRE.damage)
  world.shots.push({ from: { ...spotOf(guard), z: guard.z }, to: { ...spotOf(target), z: target.z }, weapon: 'rifle', age: 0 })
  world.makeNoise(guard, NOISE.shot)
}

const chase = (world: World, guard: Guard, seconds: number): void => {
  if (guard.errand !== null) {
    if (!go(world, guard, seconds)) return
    const dead = world.deadAlarms.find(({ alarm }) => alarm === guard.errand)
    if (dead) {
      dead.known = true
      guard.errand = null
      if (runToAlarm(world, guard)) return
    } else world.ringAlarm(guard)
    return startSearch(world, guard, guard.focus)
  }
  guard.unseen += seconds
  if (guard.unseen <= LOST_SECONDS) {
    if (!guard.legs.length && !near(guard, guard.focus, 0.5)) {
      approach(world.mission, guard, groundNear(world.mission, guard.focus))
    }
    go(world, guard, seconds)
    return
  }
  if (!runToAlarm(world, guard)) startSearch(world, guard, guard.focus)
}

const isFreeing = (world: World, guard: Guard, seconds: number): boolean => {
  const captive = world.guards.find(
    (body) =>
      body.tied &&
      body.condition !== 'dead' &&
      body.found &&
      !body.carried &&
      near(body, guard, UNTIE.reach) &&
      zoneOf(world.mission, guard, body, true, UNTIE.reach) !== null,
  )
  if (!captive || guard.climbed) {
    guard.untying = 0
    return false
  }
  guard.moving = false
  turnTo(guard, angleTo(guard, captive), seconds)
  guard.untying += seconds
  if (guard.untying < UNTIE.seconds) return true
  guard.untying = 0
  world.untie(captive)
  startSearch(world, guard, captive)
  return true
}

const cry = (world: World, guard: Guard, seconds: number): void => {
  if (guard.gagged) return
  guard.cryIn -= seconds
  if (guard.cryIn > 0) return
  guard.cryIn = CRY_SECONDS
  world.makeNoise(guard, NOISE.cry)
}

const lookAround = (guard: Guard, seconds: number) => {
  guard.facing += Math.sin(guard.timer * 2.5) * seconds * 1.4
}

// The far side of the airlock that keeps a guard from where they are going: locked, or out when they have no suit.
const barringSide = ({ mission }: World, guard: Guard, goal: Spot): Spot | null => {
  const sides = airlocksOf(mission).flatMap(({ from, to, locked }) => [
    { here: from, there: to, locked },
    { here: to, there: from, locked },
  ])
  const side = sides.find(({ here, there, locked }) => near(guard, here, 0.1) && (locked || (!guard.suit && isInVacuum(mission, there))))
  if (!side || findPath(mission, guard, groundNear(mission, goal), { suit: guard.suit }).length) return null
  return side.there
}

const investigate = (world: World, guard: Guard, seen: boolean, seconds: number): void => {
  if (seen) {
    guard.moving = false
    turnTo(guard, angleTo(guard, guard.focus), seconds)
    return
  }
  if (!go(world, guard, seconds)) return
  guard.timer -= seconds
  const barred = barringSide(world, guard, guard.focus)
  if (barred) turnTo(guard, angleTo(guard, barred), seconds)
  else lookAround(guard, seconds)
  if (guard.timer <= 0) resume(world, guard)
}

const search = (world: World, guard: Guard, seconds: number): void => {
  guard.timer -= seconds
  for (const body of world.guards) {
    const isInReach = near(body, guard, 1.2) && sameSide(world.mission, body, guard)
    if (body.condition === 'stunned' && !isDog(body) && !body.tied && body.found && !body.carried && isInReach) world.wake(body)
  }
  if (guard.timer <= 0 && !guard.climbed) return resume(world, guard)
  if (!go(world, guard, seconds)) return
  const barred = barringSide(world, guard, guard.focus)
  if (barred) {
    turnTo(guard, angleTo(guard, barred), seconds)
    return
  }
  const angle = world.random() * Math.PI * 2
  const reach = SEARCH_RADIUS * (0.4 + 0.6 * world.random())
  const { level, x, y } = guard.focus
  const spot = nearestFree(world.mission, { level, x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach })
  if (!spot || !approach(world.mission, guard, spot)) lookAround(guard, seconds)
}

const follow = (world: World, guard: Guard, seconds: number): boolean => {
  const leader = world.guards.find(({ id }) => id === guard.leader)
  if (leader?.condition !== 'up') return false
  guard.repath -= seconds
  if (near(guard, leader, FOLLOW_GAP)) {
    halt(guard)
    if (!leader.moving) turnTo(guard, leader.facing, seconds)
  } else if (guard.repath <= 0) {
    guard.repath = REPATH_SECONDS
    approach(world.mission, guard, leader)
  }
  go(world, guard, seconds)
  return true
}

// Back to their seat, once nothing worries them any more.
const board = (world: World, guard: Guard, seconds: number): void => {
  const ride = guard.ride!
  const door = doorOf(world.mission, world.vehicles[ride.vehicle]!, ride.seat)
  if (near(guard, door, 0.3)) {
    ride.aboard = true
    halt(guard)
    return
  }
  if (!guard.legs.length && !sendTo(world.mission, guard, door, { suit: guard.suit })) return
  go(world, guard, seconds)
}

const patrol = (world: World, guard: Guard, seconds: number): void => {
  if (guard.ride) return board(world, guard, seconds)
  if (guard.leader !== null && follow(world, guard, seconds)) return
  const here = guard.patrol[guard.stop]!
  if (guard.legs.length) {
    if (go(world, guard, seconds)) guard.wait = here.wait
    return
  }
  guard.moving = false
  const only = guard.patrol.length === 1
  const barred = barringSide(world, guard, here)
  if (barred) turnTo(guard, angleTo(guard, barred), seconds)
  else if (here.facing !== undefined && (only || guard.wait > 0)) turnTo(guard, radians(here.facing), seconds)
  if (only) return
  guard.wait -= seconds
  if (guard.wait > 0) return
  guard.stop = (guard.stop + 1) % guard.patrol.length
  approach(world.mission, guard, guard.patrol[guard.stop]!)
}

// A hologram a guard can see takes them to it.
const isDrawn = (world: World, guard: Guard): boolean => {
  if (guard.jaded > 0) return false
  const seen = world.holograms.find((each) => zoneOf(world.mission, guard, bodyAt(each), false) !== null)
  if (!seen) return false
  const { mission } = world
  guard.state = 'suspicion'
  guard.jaded = HOLOGRAM.weary
  guard.timer = LOOK_SECONDS
  guard.focus = spotOf(seen)
  if (!approach(mission, guard, isInWater(mission, seen) ? groundNear(mission, seen) : (nearestFree(mission, seen) ?? seen))) halt(guard)
  return true
}

const speakerTo = (world: World, { id }: Guard) =>
  world.specialists.find(({ order, worked }) => worked > 0 && order?.do === 'talk' && 'guard' in order.target && order.target.guard === id)

// Sitting in a vehicle, all they do is look at what caught their attention.
const lookFromSeat = (guard: Guard, seen: boolean, seconds: number): void => {
  if (guard.state === 'calm') return
  turnTo(guard, angleTo(guard, guard.focus), seconds)
  if (!seen) guard.timer -= seconds
  if (guard.timer <= 0) guard.state = 'calm'
}

export const detect = (guard: Guard, zone: 'near' | 'far' | null, seconds: number, times = DETECTION_SECONDS): void => {
  const change = zone ? seconds / times[zone] : -seconds / FORGET_SECONDS
  guard.detection = Math.max(0, Math.min(1, guard.detection + change))
}

const isDistracted = (world: World, guard: Guard, seconds: number): boolean => {
  const speaker = speakerTo(world, guard)
  if (speaker) {
    guard.moving = false
    turnTo(guard, angleTo(guard, speaker), seconds)
    if (speaker.worked + seconds >= TALK_SECONDS) guard.weary = WEARY_SECONDS.talk
    return true
  }
  if (!guard.glance) return false
  guard.moving = false
  turnTo(guard, angleTo(guard, guard.glance.at), seconds)
  guard.glance.left -= seconds
  if (guard.glance.left > 0) return true
  guard.glance = null
  guard.weary = WEARY_SECONDS.stone
  return true
}

// Whoever goes through an airlock, or is carried through one, neither perceives nor does anything else.
const isPassing = (world: World, guard: Guard): boolean =>
  inAirlock(guard) || (guard.carried && world.specialists.some((who) => who.carrying === guard.id && inAirlock(who)))

export const stepGuard = (world: World, guard: Guard, seconds: number): void => {
  if (guard.condition === 'dead') return
  if (isDog(guard)) return stepDog(world, guard, seconds)
  if (isPassing(world, guard)) {
    go(world, guard, seconds)
    return
  }
  if (guard.condition === 'stunned') {
    guard.wakesIn -= seconds
    if (guard.wakesIn <= 0) world.wake(guard)
    return
  }
  if (guard.condition === 'crying') return cry(world, guard, seconds)
  guard.weary = Math.max(0, guard.weary - seconds)
  // Counted from when they are done looking.
  if (guard.state === 'calm') guard.jaded = Math.max(0, guard.jaded - seconds)
  const seen = closestSeen(world, guard, seconds)
  detect(guard, seen?.zone ?? null, seconds)
  if (seen) {
    guard.focus = spotOf(seen.target)
    if (guard.detection >= 1) {
      if ('kind' in seen.target) world.expose(seen.target)
      raise(world, guard, seen.target)
    } else if (guard.detection >= SUSPICION_AT && guard.state !== 'alert') {
      if (guard.state === 'calm') guard.state = 'suspicion'
      guard.timer = Math.max(guard.timer, LOOK_SECONDS)
      halt(guard)
    }
  }
  noticeBodies(world, guard)
  if (guard.ride?.aboard) return lookFromSeat(guard, !!seen, seconds)

  if (guard.state === 'alert') {
    // Someone already after a target recognises the next one faster, but never at first glance.
    if (seen && guard.detection >= SUSPICION_AT) return fight(world, guard, seen.target, seconds)
    return chase(world, guard, seconds)
  }
  if (seen) guard.untying = 0
  else if (isFreeing(world, guard, seconds)) return
  if (guard.state === 'suspicion') return investigate(world, guard, !!seen, seconds)
  if (guard.state === 'search') return search(world, guard, seconds)
  if (isDistracted(world, guard, seconds) || isDrawn(world, guard)) return
  patrol(world, guard, seconds)
}
