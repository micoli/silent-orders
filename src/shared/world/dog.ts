import { angleTo } from '../geometry/angle'
import { distance } from '../geometry/polygon'
import type { Spot } from '../mission/schema'
import { nearestFree } from '../space/path'
import { canSee } from '../space/sight'
import { advance, approach, halt, near, sendTo, spotOf } from './body'
import { type Guard, guardEye, isDog } from './guard'
import { closestSeen, detect, go, noticeBodies, startSearch, turnTo } from './guardMind'
import { CHEST, DETECTION_SECONDS, DOG, LOST_SECONDS, STEAK, SUSPICION_AT } from './rules'
import type { World } from './world'

export interface Steak extends Spot {
  // The dog which smelled it.
  dog: number | null
  // Seconds they have been eating it.
  eaten: number
}

const REPATH_SECONDS = 0.5
const BESIDE = 1.2
const DETECTION = { near: DETECTION_SECONDS.near, far: DOG.farSeconds }

const isSmelledBy = (world: World, steak: Steak, dog: Guard): boolean =>
  isDog(dog) &&
  dog.condition === 'up' &&
  dog.state !== 'alert' &&
  !world.steaks.some((each) => each.dog === dog.id) &&
  dog.level === steak.level &&
  distance(dog, steak) <= STEAK.smell &&
  // Over a fence or a low wall, not through a wall.
  canSee(world.mission, guardEye(dog), { x: steak.x, y: steak.y, z: dog.z + CHEST.standing })

// Each steak nobody smelled yet draws the closest dog that has a way to it.
export const stepSteaks = (world: World): void => {
  for (const steak of world.steaks) {
    if (steak.dog !== null) continue
    const dogs = world.guards.filter((dog) => isSmelledBy(world, steak, dog)).sort((a, b) => distance(a, steak) - distance(b, steak))
    const dog = dogs.find((each) => sendTo(world.mission, each, nearestFree(world.mission, steak) ?? steak))
    if (!dog) continue
    steak.dog = dog.id
    Object.assign(dog, { state: 'calm', detection: 0 })
  }
}

// A dog on its way to a steak, or eating it, minds nothing else.
const feed = (world: World, dog: Guard, steak: Steak, seconds: number): void => {
  if (dog.legs.length) {
    const heading = advance(dog, DOG.speed, seconds, (link) => world.isBusy(link))
    if (heading !== null) dog.facing = heading
    return
  }
  dog.moving = false
  steak.eaten += seconds
  if (steak.eaten < STEAK.eatSeconds) return
  world.steaks = world.steaks.filter((each) => each !== steak)
  Object.assign(dog, { condition: 'stunned', state: 'calm', detection: 0, found: false })
}

const bark = (world: World, dog: Guard): void => {
  world.makeNoise(dog, DOG.bark)
  for (const guard of world.guards) {
    const isCalled = guard.id === dog.leader || distance(guard, dog) <= DOG.bark
    if (!isCalled || isDog(guard) || guard.machine || guard.condition !== 'up' || guard.state === 'alert') continue
    if (guard.level === dog.level) startSearch(world, guard, dog.focus)
  }
}

// By its master, whether they are up or not.
const heel = (world: World, dog: Guard, seconds: number): void => {
  const master = world.guards.find(({ id }) => id === dog.leader)
  if (!master || master.carried) {
    dog.moving = false
    return
  }
  dog.repath -= seconds
  if (near(dog, master, BESIDE)) {
    halt(dog)
    if (!master.moving && master.condition === 'up') turnTo(dog, master.facing, seconds)
  } else if (dog.repath <= 0) {
    dog.repath = REPATH_SECONDS
    approach(world.mission, dog, master)
  }
  go(world, dog, seconds)
}

export const stepDog = (world: World, dog: Guard, seconds: number): void => {
  // Asleep for good.
  if (dog.condition !== 'up') return
  const steak = world.steaks.find((each) => each.dog === dog.id)
  if (steak) return feed(world, dog, steak, seconds)

  const seen = closestSeen(world, dog, seconds)
  const isFar = seen && distance(dog, seen.target) > DOG.quick
  detect(dog, seen ? (isFar ? 'far' : 'near') : null, seconds, DETECTION)
  noticeBodies(world, dog)
  dog.timer = Math.max(0, dog.timer - seconds)
  if (seen) {
    dog.focus = spotOf(seen.target)
    dog.unseen = 0
    if (dog.detection >= 1 && dog.state !== 'alert') {
      if ('kind' in seen.target) world.expose(seen.target)
      dog.state = 'alert'
      dog.timer = 0
      world.alerts++
    }
    if (dog.detection >= SUSPICION_AT) {
      halt(dog)
      turnTo(dog, angleTo(dog, seen.target), seconds)
      if (dog.state === 'calm') dog.state = 'suspicion'
    }
  } else dog.unseen += seconds
  // A body found leaves it on alert with nobody to look at.
  if (dog.state === 'alert') {
    if (dog.timer <= 0) {
      bark(world, dog)
      dog.timer = DOG.barkSeconds
    }
    turnTo(dog, angleTo(dog, dog.focus), seconds)
    if (dog.unseen <= LOST_SECONDS) {
      dog.moving = false
      return
    }
  }
  if (dog.state !== 'calm' && dog.unseen <= LOST_SECONDS) return
  dog.state = 'calm'
  heel(world, dog, seconds)
}
