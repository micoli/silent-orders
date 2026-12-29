import { angleGap, angleTo, radians } from '../geometry/angle'
import { distance } from '../geometry/polygon'
import { spotOf } from './body'
import { type Guard, zoneOf } from './guard'
import { closestSeen, detect, startSearch, turnTo } from './guardMind'
import { CALL, CAMERA, DRONE, LOOK_SECONDS, SUSPICION_AT } from './rules'
import type { World } from './world'

// Rings the alarm and sends the guards around to a spot.
const call = (world: World, machine: Guard): void => {
  machine.reload = CALL.seconds
  if (world.alarmLeft <= 0) world.ringAlarm(machine)
  for (const guard of world.guards) {
    const isFree = guard.condition === 'up' && !guard.machine && (guard.state === 'calm' || guard.state === 'suspicion')
    if (isFree && distance(guard, machine.focus) <= CALL.reach) startSearch(world, guard, machine.focus)
  }
}

const noticeBodies = (world: World, machine: Guard): void => {
  for (const body of world.guards) {
    if (body.condition === 'up' || body.machine || body.found || body.carried || !zoneOf(world.mission, machine, body, true)) continue
    body.found = true
    machine.focus = spotOf(body)
    call(world, machine)
  }
}

// Straight through the air, over walls and fences. Returns whether it is there.
const fly = (machine: Guard, to: { x: number; y: number }, speed: number, seconds: number): boolean => {
  const gap = distance(machine, to)
  if (gap < 0.01) return true
  const reach = Math.min(gap, speed * seconds)
  machine.x += ((to.x - machine.x) / gap) * reach
  machine.y += ((to.y - machine.y) / gap) * reach
  machine.moving = true
  return false
}

const flyRound = (machine: Guard, seconds: number): void => {
  const stop = machine.patrol[machine.stop]!
  if (distance(machine, stop) >= 0.01) {
    if (turnTo(machine, angleTo(machine, stop), seconds) > 0.5) return
    if (distance(machine, stop) <= DRONE.speed.calm * seconds) machine.wait = stop.wait
    fly(machine, stop, DRONE.speed.calm, seconds)
    return
  }
  if (stop.facing !== undefined) turnTo(machine, radians(stop.facing), seconds)
  if (machine.patrol.length === 1) return
  machine.wait -= seconds
  if (machine.wait <= 0) machine.stop = (machine.stop + 1) % machine.patrol.length
}

const sweep = (world: World, machine: Guard, seconds: number): void => {
  const turn = Math.sin((world.time / CAMERA.sweepSeconds) * Math.PI * 2) * (radians(machine.sweep) / 2)
  turnTo(machine, radians(machine.patrol[0]!.facing ?? 0) + turn, seconds)
}

// A camera or a drone: it cannot fight, but keeps whoever it sees in sight and calls the guards.
export const stepMachine = (world: World, machine: Guard, seconds: number): void => {
  machine.moving = false
  if (machine.condition !== 'up') return
  if (machine.blind > 0) {
    machine.blind = Math.max(0, machine.blind - seconds)
    return
  }
  machine.reload = Math.max(0, machine.reload - seconds)
  // Hacked, a camera only goes on turning.
  if (machine.hacked) return sweep(world, machine, seconds)
  const seen = closestSeen(world, machine, seconds)
  detect(machine, seen?.zone ?? null, seconds)
  noticeBodies(world, machine)
  if (seen) {
    machine.focus = spotOf(seen.target)
    machine.timer = LOOK_SECONDS
    if (machine.detection >= 1 && machine.state !== 'alert') {
      machine.state = 'alert'
      world.alerts++
      if ('kind' in seen.target) world.expose(seen.target)
    } else if (machine.detection >= SUSPICION_AT && machine.state === 'calm') machine.state = 'suspicion'
    if (machine.state === 'alert' && machine.reload <= 0) call(world, machine)
  } else machine.timer -= seconds

  if (machine.state === 'calm') return machine.kind === 'drone' ? flyRound(machine, seconds) : sweep(world, machine, seconds)
  if (machine.timer <= 0) {
    machine.state = 'calm'
    return
  }
  follow(machine, seconds)
}

const follow = (machine: Guard, seconds: number): void => {
  const angle = angleTo(machine, machine.focus)
  if (machine.kind === 'drone') {
    turnTo(machine, angle, seconds)
    if (machine.state === 'alert' && distance(machine, machine.focus) > DRONE.keeps) fly(machine, machine.focus, DRONE.speed.alert, seconds)
    return
  }
  // A camera turns no further than its bracket lets it.
  const home = radians(machine.patrol[0]!.facing ?? 0)
  const most = radians(Math.max(machine.sweep, CAMERA.least)) / 2
  turnTo(machine, home + Math.max(-most, Math.min(most, angleGap(angle, home))), seconds)
}
