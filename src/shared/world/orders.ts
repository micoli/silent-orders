import { angleTo } from '../geometry/angle'
import { distance, insideAny, type Point } from '../geometry/polygon'
import { closestOn, edgesOf, lerp } from '../geometry/segment'
import { cutAt, footprintOf, withCut } from '../mission/compile'
import type { Spot } from '../mission/schema'
import { nearestFree } from '../space/path'
import { canSee } from '../space/sight'
import { halt, heightOf, spotOf } from './body'
import { ABILITIES, type Ability, type Target, type Use } from './commands'
import type { Guard } from './guard'
import { glance, raise } from './guardMind'
import { CHARGE, CHEST, EYES, GRENADE, HEAL, HEALTH, LUNGE, NOISE, PISTOL, REVIVED_HEALTH, STONE, TALK_SECONDS } from './rules'
import { chestAt, eyeOf, lieBack, type Specialist } from './specialist'
import type { World } from './world'

export interface Candidate extends Spot {
  z: number
  target: Target
}

const REPATH_SECONDS = 0.25
const STAND_OFF = 0.45

const isAwake = ({ condition, carried }: Guard) => condition === 'up' || (condition === 'crying' && !carried)

const isOnFoot = ({ machine, ride }: Pick<Guard, 'machine' | 'ride'>) => !machine && !ride?.aboard

const GUARD_IS_FIT: Partial<Record<Ability, (guard: Guard) => boolean>> = {
  knife: (guard) => isOnFoot(guard) && isAwake(guard) && guard.state !== 'alert',
  stun: (guard) => isOnFoot(guard) && isAwake(guard) && guard.state !== 'alert',
  tie: ({ condition, carried, tied }) => condition === 'stunned' && !carried && !tied,
  shoot: (guard) => isAwake(guard),
  carry: ({ condition, carried, machine }) => condition !== 'up' && !carried && !machine,
  uniform: ({ condition, carried, stripped, machine }) => condition !== 'up' && !carried && !stripped && !machine,
  talk: ({ condition, state, kind, weary, ...guard }) =>
    isOnFoot(guard) && condition === 'up' && state === 'calm' && kind !== 'officer' && weary <= 0,
}

// Whether someone can use an ability at all, whatever the target.
export const isAble = (who: Specialist, ability: Ability): boolean => {
  const { only, supply } = ABILITIES[ability]
  if (who.condition !== 'up' || who.carrying !== null || (only && only !== who.kind)) return false
  if (ability === 'talk' && !who.uniform) return false
  return !supply || who.supplies[supply] > 0
}

// What an ability can be used on now; empty for those aimed at the ground or at a fence.
export const candidatesFor = (world: World, who: Specialist, ability: Ability): Candidate[] => {
  if (!isAble(who, ability)) return []
  const { on } = ABILITIES[ability]
  if (on === 'guard') {
    return world.guards
      .filter((guard) => world.sightings.get(guard.id)?.visible && GUARD_IS_FIT[ability]!(guard))
      .map((guard) => ({ ...spotOf(guard), z: guard.z, target: { guard: guard.id } }))
  }
  if (on === 'teammate') {
    return world.specialists
      .filter((mate) => (ability === 'revive' ? mate.condition === 'down' : mate.condition === 'up' && mate.health < HEALTH))
      .map((mate) => ({ ...spotOf(mate), z: mate.z, target: { teammate: mate.kind } }))
  }
  if (on !== 'objective') return []
  return world.mission.objectives.flatMap((objective, index) => {
    const at = ability === 'take' && objective.kind === 'take' ? objective.at : ability === 'charge' && objective.kind === 'destroy' ? objective.target : null // biome-ignore format: a choice
    if (!at || world.done[index] || world.charges.some((charge) => charge.objective === index)) return []
    return [{ ...spotOf(at), z: heightOf(at.level), target: { objective: index } }]
  })
}

// What to get close to, null once the order makes no sense any more.
const aimOf = (world: World, who: Specialist, { do: ability, target }: Use): Candidate | null => {
  if ('at' in target) {
    const { at } = target
    if (!isAble(who, ability) || !world.mission.levels[at.level] || !insideAny(world.mission.levels[at.level]!.floors, at)) return null
    if (ABILITIES[ability].on === 'ground') return { ...at, z: heightOf(at.level), target }
    const cut = ABILITIES[ability].on === 'fence' ? cutAt(world.mission, at) : null
    return cut && { level: at.level, ...lerp(cut.opening.a, cut.opening.b, 0.5), z: heightOf(at.level), target }
  }
  return candidatesFor(world, who, ability).find((each) => JSON.stringify(each.target) === JSON.stringify(target)) ?? null
}

export const isPossible = (world: World, who: Specialist, use: Use): boolean => aimOf(world, who, use) !== null

// The closest point of what stands there: the side of a large target, or its centre.
const surfaceOf = (world: World, who: Point, { target, ...at }: Candidate): Point => {
  const objective = 'objective' in target ? world.mission.objectives[target.objective] : undefined
  if (objective?.kind !== 'destroy') return at
  const sides = edgesOf(footprintOf(objective.target)).map((edge) => closestOn(edge, who))
  return sides.reduce((best, side) => (distance(side, who) < distance(best, who) ? side : best))
}

// Where to stand to act: on the spot, or around what takes the room.
const standsAt = (world: World, who: Specialist, aim: Candidate): Spot[] => {
  const { mission } = world
  const { level, target } = aim
  const objective = 'objective' in target ? mission.objectives[target.objective] : undefined
  const around =
    objective?.kind === 'destroy'
      ? edgesOf(footprintOf(objective.target)).flatMap(({ a, b }) => [0.25, 0.5, 0.75].map((t) => lerp(a, b, t)))
      : [aim]
  const centre = { x: aim.x, y: aim.y }
  const spots = around.flatMap((point) => {
    if (objective?.kind === 'destroy') {
      const gap = Math.max(distance(centre, point), 0.01)
      return [lerp(centre, point, 1 + STAND_OFF / gap)]
    }
    if ('at' in target && cutAt(mission, target.at)) {
      return [0, 1, 2, 3].map((quarter) => ({ x: point.x + Math.cos((quarter * Math.PI) / 2) / 2, y: point.y + Math.sin((quarter * Math.PI) / 2) / 2 })) // biome-ignore format: a circle
    }
    return [point]
  })
  return spots
    .map((point) => nearestFree(mission, { level, ...point }))
    .filter((spot) => spot !== null)
    .sort((a, b) => distance(a, who) - distance(b, who))
}

const isInReach = (world: World, who: Specialist, ability: Ability, aim: Candidate): boolean => {
  const { reach, far } = ABILITIES[ability]
  if (who.climbed) return false
  if (ability === 'take' && !canSee(world.mission, chestAt(who), chestAt(aim))) return false
  if (!far) return who.level === aim.level && distance(who, surfaceOf(world, who, aim)) <= reach
  const height = 'guard' in aim.target ? CHEST.standing : CHEST.crawling
  return distance(who, aim) <= reach && canSee(world.mission, eyeOf(who), { x: aim.x, y: aim.y, z: aim.z + height })
}

const EFFECTS: Record<Ability, (world: World, who: Specialist, aim: Candidate) => void> = {
  knife: (world, _, aim) => world.fell(guardOf(world, aim), 'dead'),
  stun: (world, _, aim) => world.fell(guardOf(world, aim), 'stunned'),
  tie: (world, _, aim) => {
    guardOf(world, aim).tied = true
  },
  carry: (world, who, aim) => {
    const guard = guardOf(world, aim)
    guard.carried = true
    Object.assign(who, { carrying: guard.id, crawling: false })
  },
  shoot: (world, who, aim) => {
    const guard = guardOf(world, aim)
    who.armedFor = PISTOL.drawnSeconds
    world.shots.push({ from: { ...spotOf(who), z: who.z }, to: { ...spotOf(guard), z: guard.z }, age: 0 })
    hurtGuard(world, guard, PISTOL.damage, who)
    world.makeNoise(who, NOISE.shot)
  },
  take: (world, _, aim) => {
    world.done[(aim.target as { objective: number }).objective] = true
  },
  heal: (world, _, aim) => {
    const mate = mateOf(world, aim)
    mate.health = Math.min(HEALTH, mate.health + HEAL)
  },
  revive: (world, _, aim) => Object.assign(mateOf(world, aim), { condition: 'up', health: REVIVED_HEALTH, downLeft: 0 }),
  uniform: (world, who, aim) => {
    const guard = guardOf(world, aim)
    guard.stripped = true
    Object.assign(who, { uniform: guard.kind === 'officer' ? 'officer' : 'guard', exposure: 0 })
  },
  // Goes on for as long as the spy stays.
  talk: () => {},
  stone: (world, _, aim) => {
    world.noises.push({ ...spotOf(aim), z: aim.z, radius: STONE.heard, age: 0 })
    for (const guard of world.guards) if (Math.hypot(distance(guard, aim), guard.z - aim.z) <= STONE.heard) glance(guard, aim)
  },
  cut: (world, _, aim) => {
    const cut = cutAt(world.mission, (aim.target as { at: Spot }).at)
    if (!cut) return
    world.cuts.push(cut)
    world.mission = withCut(world.mission, cut)
  },
  trap: (world, _, aim) => world.traps.push(spotOf(aim)),
  charge: (world, _, aim) => world.charges.push({ ...spotOf(aim), objective: (aim.target as { objective: number }).objective, left: CHARGE.fuse }), // biome-ignore format: a call
  grenade: (world, who, aim) => {
    who.armedFor = PISTOL.drawnSeconds
    world.grenades.push({ from: { ...spotOf(who), z: who.z }, to: spotOf(aim), left: GRENADE.flight })
  },
}

const guardOf = (world: World, { target }: Candidate) => world.guards.find(({ id }) => id === (target as { guard: number }).guard)!
const mateOf = (world: World, { target }: Candidate) =>
  world.specialists.find(({ kind }) => kind === (target as { teammate: string }).teammate)!

export const hurtGuard = (world: World, guard: Guard, damage: number, from: Spot | null): void => {
  guard.health -= damage
  if (guard.health <= 0) return world.fell(guard, 'dead')
  if (from && guard.condition === 'up' && !guard.machine) raise(world, guard, from)
}

export const dropOrder = (who: Specialist): void => {
  who.order = null
  who.worked = 0
  lieBack(who)
  halt(who)
}

const work = (world: World, who: Specialist, use: Use, aim: Candidate, seconds: number): void => {
  const rule = ABILITIES[use.do]
  if (distance(who, aim) > 0.05) who.facing = angleTo(who, aim)
  who.worked += seconds
  if (use.do === 'talk') {
    if (who.worked < TALK_SECONDS) return
    return dropOrder(who)
  }
  if (who.worked < rule.seconds) return
  if (rule.supply) who.supplies[rule.supply]--
  EFFECTS[use.do](world, who, aim)
  dropOrder(who)
}

// Whether someone lying down has to stand now: the last moment that still lets them act.
const mustRise = (world: World, who: Specialist, use: Use, aim: Candidate): boolean => {
  if (!who.crawling || who.climbed) return false
  const { upright, far } = ABILITIES[use.do]
  if (far) return !isInReach(world, who, use.do, aim) && isInReach(world, { ...who, crawling: false }, use.do, aim)
  if (!upright || who.level !== aim.level) return false
  const walksAway = 'guard' in aim.target && guardOf(world, aim).moving
  const eyes = { x: who.x, y: who.y, z: who.z + EYES.standing }
  return distance(who, aim) <= (walksAway ? LUNGE.walking : LUNGE.still) && canSee(world.mission, eyes, chestAt(aim))
}

export const pursue = (world: World, who: Specialist, use: Use, seconds: number): void => {
  const aim = aimOf(world, who, use)
  if (!aim) return dropOrder(who)
  if (mustRise(world, who, use, aim)) Object.assign(who, { crawling: false, rose: true })
  if (isInReach(world, who, use.do, aim)) {
    halt(who)
    return work(world, who, use, aim, seconds)
  }
  who.worked = 0
  who.repath -= seconds
  if (who.repath > 0) return
  who.repath = REPATH_SECONDS
  // What does not move only needs one look at the way.
  if (who.legs.length && !('guard' in use.target)) return
  if (!standsAt(world, who, aim).some((spot) => world.send(who, spot))) dropOrder(who)
}
