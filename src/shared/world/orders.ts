import { angleTo } from '../geometry/angle'
import { distance, insideAny, type Point } from '../geometry/polygon'
import { closestOn, edgesOf, lerp, meetingAt } from '../geometry/segment'
import { airlocksOf, carries, cutAt, footprintOf, isInVacuum, type Link, sameSide, withCut, withUnlocked } from '../mission/compile'
import { isTimed } from '../mission/events'
import type { Spot } from '../mission/schema'
import { nearestFree, watersAround } from '../space/path'
import { canPierce, canSee } from '../space/sight'
import { halt, heightOf, spotOf } from './body'
import { ABILITIES, type Ability, hasAbility, type Target, type Use } from './commands'
import { type Guard, isDog } from './guard'
import { glance, raise } from './guardMind'
import {
  CHARGE,
  CHEST,
  DROWN_REACH,
  EYES,
  GRENADE,
  HEAL,
  HEALTH,
  HOLOGRAM,
  LUNGE,
  NOISE,
  PISTOL,
  PULSE,
  REVIVED_HEALTH,
  RIFLE,
  STEAK,
  STONE,
  TALK_SECONDS,
  WARD,
} from './rules'
import { chestAt, eyeOf, lieBack, type Specialist } from './specialist'
import { isLeadable } from './ward'
import type { World } from './world'

export interface Candidate extends Spot {
  z: number
  target: Target
}

const REPATH_SECONDS = 0.25
const STAND_OFF = 0.45

const isAwake = ({ condition, carried }: Guard) => condition === 'up' || (condition === 'crying' && !carried)

const isOnFoot = ({ machine, ride }: Pick<Guard, 'machine' | 'ride'>) => !machine && !ride?.aboard

// A dog is only put to sleep, with a steak, then carried.
const isFit = (guard: Guard, ability: Ability, rules: typeof GUARD_IS_FIT): boolean =>
  (!isDog(guard) || ability === 'carry') && rules[ability]!(guard)

const GUARD_IS_FIT: Partial<Record<Ability, (guard: Guard) => boolean>> = {
  knife: (guard) => isOnFoot(guard) && isAwake(guard),
  stun: (guard) => isOnFoot(guard) && isAwake(guard) && guard.state !== 'alert',
  tie: ({ condition, carried, tied }) => condition === 'stunned' && !carried && !tied,
  bind: ({ condition, carried, tied }) => condition === 'stunned' && !carried && !tied,
  haul: ({ condition, carried, tied }) => condition === 'stunned' && !carried && !tied,
  gag: ({ condition, carried, tied, gagged }) => condition !== 'dead' && !carried && tied && !gagged,
  loot: ({ condition, carried, tied, looted, machine }) => (condition === 'dead' || tied) && !carried && !looted && !machine,
  shoot: (guard) => isAwake(guard),
  snipe: (guard) => isAwake(guard),
  railgun: (guard) => isAwake(guard),
  drown: (guard) => isOnFoot(guard) && isAwake(guard) && guard.state !== 'alert',
  carry: ({ condition, carried, machine }) => condition !== 'up' && !carried && !machine,
  uniform: ({ condition, carried, stripped, machine }) => condition !== 'up' && !carried && !stripped && !machine,
  talk: ({ condition, state, kind, weary, ...guard }) =>
    isOnFoot(guard) && condition === 'up' && state === 'calm' && kind !== 'officer' && weary <= 0,
}

// The same, whatever happens to them before a plan gets there.
const COULD_BE_FIT: Partial<Record<Ability, (guard: Guard) => boolean>> = {
  knife: (guard) => isOnFoot(guard) && guard.condition !== 'dead',
  stun: (guard) => isOnFoot(guard) && guard.condition !== 'dead',
  tie: (guard) => isOnFoot(guard) && guard.condition !== 'dead' && !guard.tied,
  bind: (guard) => isOnFoot(guard) && guard.condition !== 'dead' && !guard.tied,
  haul: (guard) => isOnFoot(guard) && guard.condition !== 'dead' && !guard.tied,
  gag: (guard) => isOnFoot(guard) && guard.condition !== 'dead' && !guard.gagged,
  loot: ({ looted, machine }) => !looted && !machine,
  shoot: ({ condition }) => condition !== 'dead',
  snipe: ({ condition }) => condition !== 'dead',
  railgun: ({ condition }) => condition !== 'dead',
  drown: (guard) => isOnFoot(guard) && guard.condition !== 'dead',
  carry: ({ machine }) => !machine,
  uniform: ({ stripped, machine }) => !stripped && !machine,
  talk: (guard) => isOnFoot(guard) && guard.condition !== 'dead' && guard.kind !== 'officer',
}

// Whether someone can use an ability at all, whatever the target.
export const isAble = ({ mission }: Pick<World, 'mission'>, who: Specialist, ability: Ability): boolean => {
  const { supply } = ABILITIES[ability]
  if (who.condition !== 'up' || who.carrying !== null || !hasAbility(who.kind, mission.era, ability)) return false
  // From the water, one cannot aim.
  if (who.wet && ABILITIES[ability].far) return false
  if (ability === 'talk' && !who.uniform) return false
  if (ability === 'loot' && !who.loot) return false
  return !supply || who.supplies[supply] > 0
}

// Nothing that stops people stands between the water and a guard.
const isAtBank = ({ mission }: World, guard: Spot): boolean =>
  watersAround(mission, guard, DROWN_REACH).some((water) =>
    mission.levels[guard.level]!.barriers.every(
      ({ kind, ...edge }) => kind === 'water' || meetingAt({ a: water, b: guard }, edge) === null,
    ),
  )

// Drones are left to the pulse.
const isHackable = ({ kind, condition, hacked }: Guard) => kind === 'camera' && condition === 'up' && !hacked

const devicesOf = ({ mission, guards, sightings, deadAlarms, unlocked }: World): Candidate[] => [
  ...guards
    .filter((guard) => isHackable(guard) && sightings.get(guard.id)?.visible)
    .map((camera) => ({ ...spotOf(camera), z: camera.z, target: { guard: camera.id } })),
  ...mission.alarms.flatMap((at, alarm) =>
    deadAlarms.some((dead) => dead.alarm === alarm) ? [] : [{ ...spotOf(at), z: heightOf(at.level), target: { alarm } }],
  ),
  ...mission.locks.flatMap(({ level, door }, lock) =>
    unlocked.includes(lock) ? [] : [{ level, ...lerp(door.a, door.b, 0.5), z: heightOf(level), target: { lock } }],
  ),
  // Locked and unlocked at will, so always there.
  ...airlocksOf(mission).map((link, airlock) => ({ ...middleOf(link), z: heightOf(link.from.level), target: { airlock } })),
]

const middleOf = ({ from, to }: Link): Spot => ({ level: from.level, ...lerp(from, to, 0.5) })

const matesFor = ({ specialists }: World, ability: Ability): Candidate[] =>
  specialists
    .filter((mate) => (ability === 'revive' ? mate.condition === 'down' : mate.condition === 'up' && mate.health < HEALTH))
    .map((mate) => ({ ...spotOf(mate), z: mate.z, target: { teammate: mate.kind } }))

// The panels not blown yet, which only take a charge.
const wardsFor = ({ wards, escorts }: World, who?: Specialist): Candidate[] =>
  wards
    .filter((ward) => isLeadable(ward) && (!who || escorts[ward.group]!.by !== who.kind))
    .map((ward) => ({ ...spotOf(ward), z: ward.z, target: { ward: ward.id } }))

const panelsOf = ({ mission, breaches, charges }: World): Candidate[] =>
  mission.panels.flatMap(({ level, opening }, panel) => {
    if (breaches.includes(panel) || charges.some((charge) => charge.panel === panel)) return []
    return [{ level, ...lerp(opening.a, opening.b, 0.5), z: heightOf(level), target: { panel } }]
  })

const objectivesOf = (world: World, ability: Ability): Candidate[] => {
  const { mission, done, charges } = world
  const objectives = mission.objectives.flatMap((objective, index) => {
    const at = ability === 'take' && objective.kind === 'take' ? objective.at : ability === 'charge' && objective.kind === 'destroy' ? objective.target : null // biome-ignore format: a choice
    const isLaid = charges.some((charge) => charge.objective === index)
    if (ability === 'detonate') {
      const target = objective.kind === 'destroy' && objective.detonator && isLaid ? objective.target : null
      return target ? [{ ...spotOf(target), z: heightOf(target.level), target: { objective: index } }] : []
    }
    if (!at || !world.isShown(index) || done[index] || isLaid) return []
    if (objective.kind === 'destroy' && objective.needs !== undefined && !done[objective.needs]) return []
    return [{ ...spotOf(at), z: heightOf(at.level), target: { objective: index } }]
  })
  return ability === 'charge' ? [...objectives, ...panelsOf(world)] : objectives
}

const stationsOf = ({ mission }: World): Candidate[] =>
  mission.airStations.map((at, station) => ({ ...spotOf(at), z: heightOf(at.level), target: { station } }))

// What an ability can be used on now; empty for those aimed at the ground or at a fence.
export const candidatesFor = (world: World, who: Specialist, ability: Ability): Candidate[] => {
  if (!isAble(world, who, ability)) return []
  const { on } = ABILITIES[ability]
  if (on === 'guard') {
    const candidates = world.guards
      .filter((guard) => world.sightings.get(guard.id)?.visible && isFit(guard, ability, GUARD_IS_FIT))
      .filter((guard) => ability !== 'drown' || isAtBank(world, guard))
      // Nothing said in the vacuum is heard.
      .filter((guard) => ability !== 'talk' || !isInVacuum(world.mission, guard))
      .map((guard) => ({ ...spotOf(guard), z: guard.z, target: { guard: guard.id } }))
    // The marksman never walks to find an angle.
    if (ability === 'snipe') return candidates.filter((aim) => isAimable(world, who, ability, aim))
    // Nor shoots at what is only remembered, or seen through a camera.
    if (ability !== 'railgun') return candidates
    return candidates.filter((aim) => world.isWitnessed(guardOf(world, aim)) && isAimable(world, who, ability, aim))
  }
  if (on === 'device') return devicesOf(world)
  if (on === 'station') return stationsOf(world)
  if (on === 'teammate') return matesFor(world, ability)
  if (on === 'ward') return wardsFor(world, who)
  return on === 'objective' ? objectivesOf(world, ability) : []
}

const groundAim = ({ mission }: World, ability: Ability, at: Spot): Candidate | null => {
  if (!mission.levels[at.level] || !insideAny(mission.levels[at.level]!.floors, at)) return null
  if (ABILITIES[ability].on === 'ground') return { ...at, z: heightOf(at.level), target: { at } }
  const cut = ABILITIES[ability].on === 'fence' ? cutAt(mission, at) : null
  return cut && { level: at.level, ...lerp(cut.opening.a, cut.opening.b, 0.5), z: heightOf(at.level), target: { at } }
}

// What a step of a plan may aim at: whatever could be fit for it by then.
export const prospectsFor = (world: World, ability: Ability): Candidate[] => {
  const { on } = ABILITIES[ability]
  if (on === 'device') return devicesOf(world)
  if (on === 'station') return stationsOf(world)
  if (on === 'objective') return objectivesOf(world, ability)
  if (on === 'teammate') return matesFor(world, ability)
  if (on === 'ward') return wardsFor(world)
  if (on !== 'guard') return []
  return world.guards
    .filter((guard) => world.sightings.get(guard.id)?.visible && isFit(guard, ability, COULD_BE_FIT))
    .map((guard) => ({ ...spotOf(guard), z: guard.z, target: { guard: guard.id } }))
}

export const isProspect = (world: World, { do: ability, target }: Use): boolean => {
  if ('at' in target) return groundAim(world, ability, target.at) !== null
  // Someone out of sight for now may be seen again by then.
  if ('guard' in target) {
    const guard = world.guards.find(({ id }) => id === target.guard)
    return (
      !!guard && (ABILITIES[ability].on === 'device' ? isHackable(guard) : !!COULD_BE_FIT[ability] && isFit(guard, ability, COULD_BE_FIT))
    )
  }
  return prospectsFor(world, ability).some((each) => JSON.stringify(each.target) === JSON.stringify(target))
}

// Where a target is as far as the team knows, null when it is lost.
export const placeOf = ({ mission, sightings, specialists, wards }: World, target: Target): (Spot & { z: number }) | null => {
  if ('guard' in target) return sightings.get(target.guard) ?? null
  if ('teammate' in target) return specialists.find(({ kind }) => kind === target.teammate) ?? null
  if ('ward' in target) return wards.find(({ id }) => id === target.ward) ?? null
  if ('lock' in target) {
    const { level, door } = mission.locks[target.lock]!
    return { level, ...lerp(door.a, door.b, 0.5), z: heightOf(level) }
  }
  if ('airlock' in target) {
    const link = airlocksOf(mission)[target.airlock]
    return link ? { ...middleOf(link), z: heightOf(link.from.level) } : null
  }
  if ('panel' in target) {
    const { level, opening } = mission.panels[target.panel]!
    return { level, ...lerp(opening.a, opening.b, 0.5), z: heightOf(level) }
  }
  const objective = 'objective' in target ? mission.objectives[target.objective] : null
  const at = 'at' in target ? target.at : 'station' in target ? mission.airStations[target.station] : 'alarm' in target ? mission.alarms[target.alarm] : objective?.kind === 'take' ? objective.at : objective?.kind === 'destroy' ? objective.target : null // biome-ignore format: a choice
  return at ? { ...spotOf(at), z: heightOf(at.level) } : null
}

// What to get close to, null once the order makes no sense any more.
const aimOf = (world: World, who: Specialist, { do: ability, target }: Use): Candidate | null => {
  if ('at' in target) {
    return isAble(world, who, ability) ? groundAim(world, ability, target.at) : null
  }
  return candidatesFor(world, who, ability).find((each) => JSON.stringify(each.target) === JSON.stringify(target)) ?? null
}

export const isPossible = (world: World, who: Specialist, use: Use): boolean => aimOf(world, who, use) !== null

// The closest point of what stands there: the side of a large target, or its centre.
const surfaceOf = (world: World, who: Point, { target, ...at }: Candidate): Point => {
  if ('lock' in target) return closestOn(world.mission.locks[target.lock]!.door, who)
  if ('panel' in target) return closestOn(world.mission.panels[target.panel]!.opening, who)
  const objective = 'objective' in target ? world.mission.objectives[target.objective] : undefined
  if (objective?.kind !== 'destroy') return at
  const sides = edgesOf(footprintOf(objective.target)).map((edge) => closestOn(edge, who))
  return sides.reduce((best, side) => (distance(side, who) < distance(best, who) ? side : best))
}

// Where to stand to act: on the spot, or around what takes the room.
const standsAt = (world: World, who: Specialist, aim: Candidate): Spot[] => {
  const { mission } = world
  const { level, target } = aim
  if (who.order?.do === 'drown') return watersAround(mission, aim, DROWN_REACH).sort((a, b) => distance(a, who) - distance(b, who))
  if ('airlock' in target) {
    const { from, to } = airlocksOf(mission)[target.airlock]!
    return [from, to].sort((a, b) => distance(a, who) - distance(b, who))
  }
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
    if ('lock' in target || 'panel' in target || ('at' in target && cutAt(mission, target.at))) {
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
  if (who.climbed || (ability === 'drown' ? !who.wet : who.wet && ability !== 'take')) return false
  if (ability === 'disable' && 'guard' in aim.target && !canSee(world.mission, chestAt(who), aim)) return false
  if ((ability === 'take' || ability === 'refill' || ability === 'escort') && !canSee(world.mission, chestAt(who), chestAt(aim)))
    return false
  if (ability === 'talk' && !carries(world.mission, who, aim)) return false
  if (!far) {
    // A panel is acted on from either side, and a locked door only stands within a compartment.
    const isThrough = !('panel' in aim.target || 'lock' in aim.target) && !sameSide(world.mission, who, aim)
    return !isThrough && who.level === aim.level && distance(who, surfaceOf(world, who, aim)) <= reach
  }
  if (ability === 'hack') return isInHackReach(world, who, aim)
  if (ability === 'detonate') return true
  const height = 'guard' in aim.target ? CHEST.standing : CHEST.crawling
  if (distance(who, aim) > reach) return false
  // A machine is aimed at where it is, not above.
  if (ability === 'railgun') {
    const isMachine = 'guard' in aim.target && guardOf(world, aim).machine
    return canPierce(world.mission, eyeOf(who), { x: aim.x, y: aim.y, z: aim.z + (isMachine ? 0 : height) })
  }
  return canSee(world.mission, eyeOf(who), { x: aim.x, y: aim.y, z: aim.z + height })
}

// An airlock is hacked from either of its sides; a camera is looked at where it is.
export const isInHackReach = (world: World, who: Specialist, aim: Candidate): boolean => {
  const { target } = aim
  const link = 'airlock' in target ? airlocksOf(world.mission)[target.airlock]! : null
  const points = link ? [link.from, link.to].map((end) => ({ ...end, z: heightOf(end.level) })) : [aim]
  const height = 'guard' in target ? 0 : CHEST.standing
  return points.some(
    (point) =>
      who.level === point.level &&
      distance(who, point) <= ABILITIES.hack.reach &&
      canSee(world.mission, eyeOf(who), { x: point.x, y: point.y, z: point.z + height }),
  )
}

const isAimable = (world: World, who: Specialist, ability: Ability, aim: Candidate): boolean =>
  [who, { ...who, crawling: false }].some((each) => isInReach(world, each, ability, aim))

const fire = (world: World, who: Specialist, aim: Candidate, weapon: 'pistol' | 'rifle', noise: number): void => {
  const { damage, drawnSeconds } = weapon === 'rifle' ? RIFLE : PISTOL
  const guard = guardOf(world, aim)
  who.armedFor = drawnSeconds
  world.shots.push({ from: { ...spotOf(who), z: who.z }, to: { ...spotOf(guard), z: guard.z }, weapon, age: 0 })
  hurtGuard(world, guard, damage, who)
  world.makeNoise(who, noise)
}

const disableDevice = (world: World, target: Target): void => {
  if ('alarm' in target) world.deadAlarms.push({ alarm: target.alarm, known: false })
  if (!('lock' in target)) return
  world.unlocked.push(target.lock)
  world.mission = withUnlocked(world.mission, target.lock)
}

const EFFECTS: Record<Ability, (world: World, who: Specialist, aim: Candidate) => void> = {
  escort: (world, who, { target }) => {
    const { group } = world.wards.find(({ id }) => id === (target as { ward: number }).ward)!
    Object.assign(world.escorts[group]!, { by: who.kind, taken: true, tied: false })
  },
  knife: (world, _, aim) => world.fell(guardOf(world, aim), 'dead'),
  stun: (world, _, aim) => world.fell(guardOf(world, aim), 'stunned'),
  tie: (world, _, aim) => {
    guardOf(world, aim).tied = true
  },
  bind: (world, _, aim) => {
    Object.assign(guardOf(world, aim), { tied: true, gagged: true })
  },
  haul: (world, who, aim) => {
    EFFECTS.bind(world, who, aim)
    EFFECTS.carry(world, who, aim)
  },
  gag: (world, _, aim) => {
    guardOf(world, aim).gagged = true
  },
  carry: (world, who, aim) => {
    const guard = guardOf(world, aim)
    guard.carried = true
    Object.assign(who, { carrying: guard.id, crawling: false })
  },
  shoot: (world, who, aim) => fire(world, who, aim, 'pistol', NOISE.shot),
  snipe: (world, who, aim) => fire(world, who, aim, 'rifle', NOISE.rifle),
  railgun: (world, who, aim) => fire(world, who, aim, 'rifle', NOISE.railgun),
  disable: (world, _, { target }) => {
    if ('guard' in target) return world.fell(guardOf(world, { target }), 'dead')
    disableDevice(world, target)
  },
  hack: (world, _, { target }) => {
    if ('airlock' in target) return world.toggleAirlock(target.airlock)
    if (!('guard' in target)) return disableDevice(world, target)
    Object.assign(guardOf(world, { target }), { hacked: true, state: 'calm', detection: 0 })
  },
  hologram: (world, _, aim) => {
    world.holograms.push({ ...spotOf(aim), left: HOLOGRAM.seconds })
  },
  // Nobody is hurt: machines within reach see nothing for a while.
  pulse: (world, who, aim) => {
    who.armedFor = PISTOL.drawnSeconds
    for (const machine of world.guards) {
      if (!machine.machine || machine.level !== aim.level || distance(machine, aim) > PULSE.radius) continue
      Object.assign(machine, { blind: PULSE.seconds, state: 'calm', detection: 0, moving: false })
    }
    world.pulses.push({ ...spotOf(aim), z: aim.z, radius: PULSE.radius, age: 0 })
    world.makeNoise(aim, NOISE.pulse)
  },
  // Nobody ever finds the body.
  drown: (world, _, aim) => {
    const guard = guardOf(world, aim)
    world.fell(guard, 'dead')
    world.guards = world.guards.filter((each) => each !== guard)
  },
  steak: (world, _, aim) => {
    world.steaks.push({ ...spotOf(aim), dog: null, eaten: 0 })
  },
  take: (world, who, aim) => {
    const index = (aim.target as { objective: number }).objective
    world.done[index] = true
    const objective = world.mission.objectives[index]
    if (objective?.kind === 'take' && objective.item === 'steaks') who.supplies.steaks += STEAK.taken
  },
  loot: (world, who, aim) => {
    if (!who.loot) return
    guardOf(world, aim).looted = true
    who.supplies[who.loot.supply] += who.loot.count
    world.finds.push({ ...who.loot, by: who.kind, age: 0 })
  },
  heal: (world, _, aim) => {
    const mate = mateOf(world, aim)
    mate.health = Math.min(HEALTH, mate.health + HEAL)
  },
  revive: (world, who, aim) => {
    const mate = mateOf(world, aim)
    Object.assign(mate, { condition: 'up', health: REVIVED_HEALTH, downLeft: 0 })
    if (!world.mission.airRooms) return
    // Or they would get up without any, and fall again.
    const half = (who.supply + mate.supply) / 2
    who.supply = half
    mate.supply = half
  },
  refill: (world, who) => {
    who.supply = world.mission.airSupply
  },
  uniform: (world, who, aim) => {
    const guard = guardOf(world, aim)
    guard.stripped = true
    const uniform = guard.kind === 'officer' ? 'officer' : 'guard'
    Object.assign(who, { uniform, suitlessUniform: !guard.suit, exposure: 0 })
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
  charge: (world, _, aim) => {
    const target = aim.target as { objective: number } | { panel: number }
    const objective = 'objective' in target ? world.mission.objectives[target.objective] : undefined
    const held = objective?.kind === 'destroy' && objective.detonator ? { held: true } : {}
    const timed = 'objective' in target && isTimed(world.mission.events, target.objective) ? { timed: true } : {}
    world.charges.push({ ...spotOf(aim), ...target, ...held, ...timed, left: CHARGE.fuse })
  },
  detonate: (world) => world.detonate(),
  grenade: (world, who, aim) => {
    who.armedFor = PISTOL.drawnSeconds
    world.grenades.push({ from: { ...spotOf(who), z: who.z }, to: spotOf(aim), left: GRENADE.flight })
  },
}

const guardOf = (world: World, { target }: Pick<Candidate, 'target'>) =>
  world.guards.find(({ id }) => id === (target as { guard: number }).guard)!
const mateOf = (world: World, { target }: Candidate) =>
  world.specialists.find(({ kind }) => kind === (target as { teammate: string }).teammate)!

export const hurtGuard = (world: World, guard: Guard, damage: number, from: Spot | null): void => {
  if (isDog(guard)) return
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

// How an order came to its end, null while it goes on.
export type Ending = 'done' | 'failed' | null

const giveUp = (who: Specialist): Ending => {
  dropOrder(who)
  return 'failed'
}

const secondsOf = ({ wards, escorts }: World, { target }: Use, seconds: number): number => {
  if (!('ward' in target)) return seconds
  return escorts[wards.find(({ id }) => id === target.ward)!.group]!.tied ? WARD.untie : seconds
}

const work = (world: World, who: Specialist, use: Use, aim: Candidate, seconds: number): Ending => {
  const rule = ABILITIES[use.do]
  if (distance(who, aim) > 0.05) who.facing = angleTo(who, aim)
  who.worked += seconds
  if (use.do === 'talk') {
    if (who.worked < TALK_SECONDS) return null
    dropOrder(who)
    return 'done'
  }
  if (who.worked < secondsOf(world, use, rule.seconds)) return null
  if (rule.supply) who.supplies[rule.supply]--
  EFFECTS[use.do](world, who, aim)
  dropOrder(who)
  return 'done'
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

export const pursue = (world: World, who: Specialist, use: Use, seconds: number): Ending => {
  const aim = aimOf(world, who, use)
  if (!aim) return giveUp(who)
  if (mustRise(world, who, use, aim)) Object.assign(who, { crawling: false, rose: true })
  if (isInReach(world, who, use.do, aim)) {
    halt(who)
    return work(world, who, use, aim, seconds)
  }
  who.worked = 0
  who.repath -= seconds
  if (who.repath > 0) return null
  who.repath = REPATH_SECONDS
  // What does not move only needs one look at the way.
  if (who.legs.length && !('guard' in use.target) && !('ward' in use.target)) return null
  return standsAt(world, who, aim).some((spot) => world.send(who, spot)) ? null : giveUp(who)
}
