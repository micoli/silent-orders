import { angleGap, angleTo, radians } from '../geometry/angle'
import { distance } from '../geometry/polygon'
import type { Spot } from '../mission/schema'
import { nearestFree } from '../space/path'
import { advance, halt, near, sendTo, spotOf } from './body'
import { type Guard, zoneOf } from './guard'
import {
  ALARM_REACH,
  DETECTION_SECONDS,
  FORGET_SECONDS,
  GUARD_FIRE,
  GUARD_SPEED,
  LOOK_SECONDS,
  LOST_SECONDS,
  NOISE,
  SEARCH_RADIUS,
  SEARCH_SECONDS,
  SUSPICION_AT,
} from './rules'
import type { Specialist } from './specialist'
import type { World } from './world'

const TURN = { calm: 4, suspicion: 5, alert: 8, search: 7 }
const REPATH_SECONDS = 0.5
const FOLLOW_GAP = 1.2

const turnTo = (guard: Guard, angle: number, seconds: number) => {
  const gap = angleGap(angle, guard.facing)
  guard.facing += Math.sign(gap) * Math.min(Math.abs(gap), TURN[guard.state] * seconds)
  return Math.abs(gap)
}

const go = (guard: Guard, seconds: number): boolean => {
  const heading = advance(guard, GUARD_SPEED[guard.state], seconds)
  if (heading !== null) turnTo(guard, heading, seconds)
  return !guard.legs.length
}

export const startSearch = (world: World, guard: Guard, focus: Spot): void => {
  guard.state = 'search'
  guard.errand = null
  guard.timer = SEARCH_SECONDS
  guard.focus = spotOf(focus)
  if (!sendTo(world.mission, guard, nearestFree(world.mission, focus) ?? focus)) halt(guard)
}

const raise = (world: World, guard: Guard, focus: Spot): void => {
  guard.focus = spotOf(focus)
  if (guard.state === 'alert') return
  world.alerts++
  guard.state = 'alert'
  guard.unseen = 0
  guard.reload = GUARD_FIRE.seconds
  guard.repath = 0
  guard.errand = null
  halt(guard)
}

const resume = (world: World, guard: Guard): void => {
  guard.state = 'calm'
  guard.wait = 0
  guard.repath = 0
  if (!sendTo(world.mission, guard, guard.patrol[guard.stop]!)) halt(guard)
}

// A noise draws whoever hears it, except a guard who already has someone in front of them.
export const hear = (world: World, guard: Guard, at: Spot): void => {
  if (guard.condition !== 'up' || guard.state === 'alert') return
  const known = guard.state !== 'calm' && guard.legs.length > 0 && near(guard.focus, at, 1.5)
  guard.timer = Math.max(guard.timer, LOOK_SECONDS)
  if (known) return
  guard.focus = spotOf(at)
  if (guard.state === 'calm') guard.state = 'suspicion'
  if (!sendTo(world.mission, guard, nearestFree(world.mission, at) ?? at)) halt(guard)
}

const closestSeen = (world: World, guard: Guard) => {
  let seen: { target: Specialist; zone: 'near' | 'far'; gap: number } | null = null
  for (const target of world.specialists) {
    if (target.condition !== 'up') continue
    const zone = zoneOf(world.mission, guard, target, target.crawling)
    if (!zone || (zone === 'far' && target.crawling)) continue
    const gap = distance(guard, target)
    if (!seen || gap < seen.gap) seen = { target, zone, gap }
  }
  return seen
}

const noticeBodies = (world: World, guard: Guard): void => {
  for (const body of world.guards) {
    if (body === guard || body.condition === 'up' || body.found || body.carried) continue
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
    .filter(({ gap }) => gap <= ALARM_REACH)
    .sort((a, b) => a.gap - b.gap)
  if (!closest || !(near(guard, closest.alarm, 0.1) || sendTo(world.mission, guard, closest.alarm))) return false
  guard.errand = closest.index
  return true
}

const fight = (world: World, guard: Guard, target: Specialist, seconds: number): void => {
  guard.unseen = 0
  guard.errand = null
  guard.repath -= seconds
  const close = distance(guard, target) <= GUARD_FIRE.range
  if (close) halt(guard)
  else if (guard.repath <= 0) {
    guard.repath = REPATH_SECONDS
    sendTo(world.mission, guard, nearestFree(world.mission, target) ?? target)
  }
  advance(guard, GUARD_SPEED.alert, seconds)
  const aimed = turnTo(guard, angleTo(guard, target), seconds) < 0.3
  guard.reload -= seconds
  if (!close || !aimed || guard.climbed || guard.reload > 0) return
  guard.reload = GUARD_FIRE.seconds
  world.hurt(target, GUARD_FIRE.damage)
  world.shots.push({ from: { ...spotOf(guard), z: guard.z }, to: { ...spotOf(target), z: target.z }, age: 0 })
  world.makeNoise(guard, NOISE.shot)
}

const chase = (world: World, guard: Guard, seconds: number): void => {
  if (guard.errand !== null) {
    if (!go(guard, seconds)) return
    world.ringAlarm(guard)
    return startSearch(world, guard, guard.focus)
  }
  guard.unseen += seconds
  if (guard.unseen <= LOST_SECONDS) {
    if (!guard.legs.length && !near(guard, guard.focus, 0.5)) {
      sendTo(world.mission, guard, nearestFree(world.mission, guard.focus) ?? guard.focus)
    }
    go(guard, seconds)
    return
  }
  if (!runToAlarm(world, guard)) startSearch(world, guard, guard.focus)
}

const lookAround = (guard: Guard, seconds: number) => {
  guard.facing += Math.sin(guard.timer * 2.5) * seconds * 1.4
}

const investigate = (world: World, guard: Guard, seen: boolean, seconds: number): void => {
  if (seen) {
    guard.moving = false
    turnTo(guard, angleTo(guard, guard.focus), seconds)
    return
  }
  if (!go(guard, seconds)) return
  guard.timer -= seconds
  lookAround(guard, seconds)
  if (guard.timer <= 0) resume(world, guard)
}

const search = (world: World, guard: Guard, seconds: number): void => {
  guard.timer -= seconds
  for (const body of world.guards) {
    if (body.condition === 'stunned' && body.found && !body.carried && near(body, guard, 1.2)) world.wake(body)
  }
  if (guard.timer <= 0 && !guard.climbed) return resume(world, guard)
  if (!go(guard, seconds)) return
  const angle = world.random() * Math.PI * 2
  const reach = SEARCH_RADIUS * (0.4 + 0.6 * world.random())
  const { level, x, y } = guard.focus
  const spot = nearestFree(world.mission, { level, x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach })
  if (!spot || !sendTo(world.mission, guard, spot)) lookAround(guard, seconds)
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
    sendTo(world.mission, guard, leader)
  }
  go(guard, seconds)
  return true
}

const patrol = (world: World, guard: Guard, seconds: number): void => {
  if (guard.leader !== null && follow(world, guard, seconds)) return
  const here = guard.patrol[guard.stop]!
  if (guard.legs.length) {
    if (go(guard, seconds)) guard.wait = here.wait
    return
  }
  guard.moving = false
  const only = guard.patrol.length === 1
  if (here.facing !== undefined && (only || guard.wait > 0)) turnTo(guard, radians(here.facing), seconds)
  if (only) return
  guard.wait -= seconds
  if (guard.wait > 0) return
  guard.stop = (guard.stop + 1) % guard.patrol.length
  sendTo(world.mission, guard, guard.patrol[guard.stop]!)
}

export const stepGuard = (world: World, guard: Guard, seconds: number): void => {
  if (guard.condition === 'dead') return
  if (guard.condition === 'stunned') {
    guard.wakesIn -= seconds
    if (guard.wakesIn <= 0) world.wake(guard)
    return
  }
  const seen = closestSeen(world, guard)
  const change = seen ? seconds / DETECTION_SECONDS[seen.zone] : -seconds / FORGET_SECONDS
  guard.detection = Math.max(0, Math.min(1, guard.detection + change))
  if (seen) {
    guard.focus = spotOf(seen.target)
    if (guard.detection >= 1) raise(world, guard, seen.target)
    else if (guard.detection >= SUSPICION_AT && guard.state !== 'alert') {
      if (guard.state === 'calm') guard.state = 'suspicion'
      guard.timer = Math.max(guard.timer, LOOK_SECONDS)
      halt(guard)
    }
  }
  noticeBodies(world, guard)

  if (guard.state === 'alert') {
    // Someone already after a target recognises the next one faster, but never at first glance.
    if (seen && guard.detection >= SUSPICION_AT) return fight(world, guard, seen.target, seconds)
    return chase(world, guard, seconds)
  }
  if (guard.state === 'suspicion') return investigate(world, guard, !!seen, seconds)
  if (guard.state === 'search') return search(world, guard, seconds)
  patrol(world, guard, seconds)
}
