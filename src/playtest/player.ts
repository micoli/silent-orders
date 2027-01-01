import { distance, insidePolygon } from '../shared/geometry/polygon'
import { closestOn, edgesOf, lerp } from '../shared/geometry/segment'
import {
  carries,
  cutAt,
  footprintOf,
  isInVacuum,
  type Mission,
  withAirlocks,
  withBreach,
  withCut,
  withUnlocked,
} from '../shared/mission/compile'
import { isTimed } from '../shared/mission/events'
import type { SpecialistKind, Spot } from '../shared/mission/schema'
import { isInWater, nearestFree } from '../shared/space/path'
import { canPierce, canSee, type Eye } from '../shared/space/sight'
import { advance, heightOf, inAirlock, sendTo } from '../shared/world/body'
import type { Ability, Command, Target } from '../shared/world/commands'
import { isBlended, isPeopled } from '../shared/world/crowd'
import { isInHackReach } from '../shared/world/orders'
import {
  ARM_REACH,
  CHARGE,
  CHEST,
  CROWD,
  DROWN_REACH,
  EYES,
  HACK,
  NOISE,
  REFILL_SECONDS,
  RIFLE,
  STEAK,
  TAKE_REACH,
  TICK_SECONDS,
  VACUUM,
  WARD,
} from '../shared/world/rules'
import { chestAt, eyeOf, isLow, paceOf, type Specialist, sightOf, waysOf } from '../shared/world/specialist'
import { isLeadable, type Ward } from '../shared/world/ward'
import { type Charge, World } from '../shared/world/world'
import { breathRate, floorAir, leastAir, secondsToAir } from './air'
import { dogIdOf, placeOf, targetOf } from './devices'
import { Forecast, FRAME, type Look, undisturbed } from './forecast'
import { type Phase, planWalk, type Waypoint } from './planner'
import { type Device, type HackDevice, type Step, type Walkthrough, walkthroughProblems } from './walkthrough'

export interface Hand {
  // Seconds between deciding and clicking, at least and at most.
  reaction: [number, number]
  // How far from the aimed spot a click can land.
  aim: number
  // Seconds they leave between them and a cone, for want of precision.
  caution: number
}

export const STEADY: Hand = { reaction: [0.3, 0.6], aim: 0.15, caution: 0.75 }
export const SLOPPY: Hand = { reaction: [0.4, 1.3], aim: 0.35, caution: 1 }

// One order given by the player.
export interface Click {
  tick: number
  who: SpecialistKind
  command: Command
}

export interface Playthrough {
  world: World
  clicks: Click[]
  // Why the player gave up, null when the mission was won.
  failure: Failure | null
  // The least air each specialist had at any time, in seconds; empty when there is air everywhere.
  lowest: Partial<Record<SpecialistKind, number>>
}

export interface Failure {
  reason: string
  // The step of the walkthrough they were at, past the last one when leaving.
  step: number
  who: SpecialistKind
  at: Spot
  // Seconds of air they had left, in a mission with a vacuum.
  air?: number
  // The ward who was killed, when that lost the game.
  ward?: { id: number; group: number; at: Spot }
}

const PATIENCE = 30
// Passers-by move on: how long a spot among them is asked to stay safe.
const AMONG = { rest: 2, notice: 1.5 }
const LIMIT = 2400
// Leaves room for a click that lands beside its target.
const SLACK = 0.25
export const REST = 45
const BLAST_SPARE = 1.5
// The vacuum they keep in hand before going back inside.
const HOMEWARD = 8
// How long they keep a guard in their sights, and what they leave between a shot and who could hear it.
const AIMING = { seconds: 2.5, spare: 1 }
// Where a steak is looked for: how far apart, how many are tried, and how long a sleeping dog is watched over.
const BAIT = { spacing: 1.5, tries: 60, watched: 90, asleep: 30, patience: 180, again: 3 }
// Left between the throw and someone finding a dog which is then carried away.
const CARRY_OFF = 30

const lookOf = (who: Specialist): Look => ({
  crawling: isLow(who),
  uniform: who.carrying === null ? who.uniform : null,
  suitless: who.suitlessUniform,
  bare: who.running || who.order !== null || who.carrying !== null || who.armedFor > 0,
})

class GivenUp extends Error {
  constructor(
    reason: string,
    readonly who?: SpecialistKind,
  ) {
    super(reason)
  }
}

const seededRandom = (seed: number) => {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Plays like one person: a single click at a time, late and slightly off, for whichever specialist needs it.
class Player {
  readonly clicks: Click[] = []
  private readonly random: () => number
  private forecast: Forecast
  private tick = 0
  private step = 0
  private busy: SpecialistKind
  private readonly deadline = Date.now() + 400_000
  private readonly shelters: Phase[]
  readonly lowest: Playthrough['lowest'] = {}
  private readonly airless: boolean
  private isToppingUp = false

  constructor(
    private readonly mission: Mission,
    readonly world: World,
    private readonly hand: Hand,
    seed: number,
  ) {
    this.random = seededRandom(seed)
    this.busy = world.specialists[0]!.kind
    this.airless = !!mission.airRooms
    const anywhere = [REST, REST / 4].map((seconds) => this.resting(undefined, seconds))
    // Inside first, where the air lasts.
    const inside = this.airless ? [REST, REST / 4].map((seconds) => this.resting((spot) => this.isInside(spot), seconds)) : []
    this.shelters = [...inside, ...anywhere]
    this.forecast = new Forecast(mission, world, hand.caution)
  }

  play(steps: Walkthrough): void {
    const [problem] = walkthroughProblems(this.mission.era, steps)
    if (problem) throw new GivenUp(problem)
    steps.forEach((step, i) => {
      this.step = i
      this.busy = step.who
      this.follow(step, steps.slice(i + 1))
      // Nobody waits outside for the others, unless told to go there.
      if (!('go' in step) && steps[i + 1]?.who !== step.who) this.takeCover(step.who)
    })
    this.step = steps.length
    while (this.world.outcome === 'playing') {
      const { extraction } = this.world.mission
      const { level, points } = extraction
      const arrived = (who: Specialist) => who.level === level && insidePolygon(points, who)
      const next = this.world.specialists.find((who) => !arrived(who))
      if (next) this.walk(next.kind, [this.leaving()], () => arrived(next) || this.world.mission.extraction !== extraction)
      else this.pass(1)
      const down = this.world.specialists.find(({ condition }) => condition !== 'up')
      if (down) throw new GivenUp('is down', down.kind)
      if (this.world.time > LIMIT) throw new GivenUp('the extraction stays closed')
    }
  }

  private leaving(): Phase {
    const { level, points } = this.world.mission.extraction
    const towards = { level, x: (points[0]!.x + points[2]!.x) / 2, y: (points[0]!.y + points[2]!.y) / 2 }
    return {
      towards,
      finish: (spot, from, to) =>
        spot.level === level && to >= from + REST && [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([dx, dy]) => insidePolygon(points, { x: spot.x + dx!, y: spot.y + dy! })) ? from : null, // biome-ignore format: a condition
    }
  }

  // Waits, out of sight, for an event to reveal what comes next.
  private await(objective: number): void {
    const started = this.world.time
    while (!this.world.isShown(objective)) {
      if (this.world.outcome !== 'playing' || this.world.time > started + LIMIT / 8) throw new GivenUp('it is never revealed')
      for (const { kind } of this.world.specialists) this.hide(kind, 6)
      this.pass(0.5)
    }
  }

  // A charge armed by an event, before or after it is.
  private isFused({ objective }: Charge): boolean {
    return objective !== undefined && isTimed(this.mission.events, objective)
  }

  private isOutOfReach(spot: Spot, reach: number, isFeared: (charge: Charge) => boolean): boolean {
    return this.world.charges.every((charge) => !isFeared(charge) || spot.level !== charge.level || distance(spot, charge) > reach)
  }

  // Out of reach of every charge waiting for the order or for an event.
  private standClear(kind: SpecialistKind): void {
    const isFar = (spot: Spot, reach: number) => this.isOutOfReach(spot, reach, (charge) => !!charge.held || this.isFused(charge))
    if (isFar(this.specialist(kind), CHARGE.radius + BLAST_SPARE / 2)) return
    // Less is asked of where they are than of the spot, as the click may land short of it.
    const away = this.resting((spot) => isFar(spot, CHARGE.radius + BLAST_SPARE))
    this.walk(kind, [away], () => isFar(this.specialist(kind), CHARGE.radius + BLAST_SPARE / 2))
  }

  private detonate(who: SpecialistKind, objective: number): void {
    const started = this.world.time
    while (!this.world.isConvoyAtCharges) {
      if (this.world.outcome !== 'playing' || this.world.time > started + LIMIT / 4) throw new GivenUp('no convoy comes')
      for (const { kind } of this.world.specialists) this.hide(kind, 6)
      this.pass(0.5)
    }
    for (const { kind } of this.world.specialists) this.standClear(kind)
    this.act(who, 'detonate', { objective }, [this.resting()], () => this.world.done[objective]!)
  }

  private follow(step: Step, next: Walkthrough): void {
    const { who } = step
    if ('go' in step) {
      const [x, y, level = 0] = step.go
      const goal = { level, x, y }
      this.walk(who, [this.standing(goal)], () => this.isNear(who, goal, 0.8))
      return this.gather(who)
    }
    if ('escort' in step) return this.escort(who, step.escort)
    if ('wait' in step) {
      this.click(who, { do: 'wait' })
      return
    }
    if ('cut' in step) {
      const [x, y, level = 0] = step.cut
      const at = { level, x, y }
      const cut = cutAt(this.world.mission, at)
      if (!cut) throw new GivenUp('no fence there')
      const { a, b } = cut.opening
      const middle = { level, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const phase = this.acting(4, middle, (spot) => spot.level === level && distance(spot, middle) <= ARM_REACH - SLACK)
      const before = this.world.cuts.length
      return this.act(who, 'cut', { at }, [{ ...phase, opens: withCut(this.world.mission, cut) }, this.resting()], () => this.world.cuts.length > before) // biome-ignore format: a call
    }
    if ('take' in step) {
      this.await(step.take)
      const objective = this.mission.objectives[step.take]!
      if (objective.kind !== 'take') throw new GivenUp('nothing to take')
      const { at } = objective
      const phase = this.acting(1.2, at, (spot) => spot.level === at.level && distance(spot, at) <= TAKE_REACH - SLACK && canSee(this.world.mission, chestAt(spot), chestAt(at))) // biome-ignore format: a call
      return this.act(who, 'take', { objective: step.take }, [phase, this.resting()], () => this.world.done[step.take]!)
    }
    if ('charge' in step) {
      this.await(step.charge)
      const objective = this.mission.objectives[step.charge]!
      if (objective.kind !== 'destroy') throw new GivenUp('nothing to destroy')
      const { target } = objective
      const sides = edgesOf(footprintOf(target))
      const isClose = (spot: Spot) =>
        spot.level === target.level && sides.some((side) => distance(closestOn(side, spot), spot) <= ARM_REACH - SLACK)
      const away = this.resting((spot) => spot.level !== target.level || distance(spot, target) > CHARGE.radius + BLAST_SPARE)
      const isSet = () => this.world.done[step.charge]! || this.world.charges.some(({ objective }) => objective === step.charge)
      this.act(who, 'charge', { objective: step.charge }, [this.acting(4, target, isClose), away], isSet)
      if (!objective.detonator && !isTimed(this.mission.events, step.charge))
        return this.walk(who, [away], () => this.world.done[step.charge]!)
      return this.standClear(who)
    }
    if ('detonate' in step) return this.detonate(who, step.detonate)
    if ('hide' in step) {
      this.reachBody(who, 'carry', step.hide)
      const [x, y, level = 0] = step.at
      const goal = { level, x, y }
      this.walk(who, [this.standing(goal)], () => this.isNear(who, goal, 0.8))
      this.click(who, { do: 'drop' })
      return
    }
    if ('uniform' in step) return this.reachBody(who, 'uniform', step.uniform)
    if ('disable' in step) return this.disable(who, step.disable)
    if ('hack' in step) return this.hack(who, step.hack)
    if ('refill' in step) return this.refill(who, step.refill)
    if ('breach' in step) return this.breach(who, step.breach)
    if ('railgun' in step)
      return this.act(who, 'railgun', { guard: step.railgun }, [this.railing(who, step.railgun)], () => this.isDown(step.railgun))
    if ('snipe' in step) return this.act(who, 'snipe', { guard: step.snipe }, [this.sniping(step.snipe)], () => this.isDown(step.snipe))
    if ('drown' in step) return this.drown(who, step.drown)
    if ('steak' in step) return this.bait(who, step.steak, next)
    const [ability, id] = 'stun' in step ? (['stun', step.stun] as const) : (['knife', step.knife] as const)
    const behind: Phase = {
      towards: undefined,
      lasts: 0,
      finish: (spot, from, to) => {
        for (let time = from; time <= Math.min(to, from + 60); time += FRAME) {
          const guard = this.forecast.guardAt(id, time)
          if (guard?.level !== spot.level || distance(guard, spot) > 1.5) continue
          if (canSee(this.world.mission, chestAt(spot), chestAt(guard))) return time
        }
        return null
      },
    }
    return this.act(who, ability, { guard: id }, [behind], () => this.isDown(id))
  }

  // A drowned guard is gone.
  private isDown(id: number): boolean {
    return this.guard(id)?.condition !== 'up'
  }

  // From where the guard stays in sight for the time of a shot, out of earshot of the others.
  private aiming(id: number, noise: number, isSeen: (spot: Spot, eye: Eye, guard: Eye) => boolean): Phase {
    const steps = Math.ceil(AIMING.seconds / FRAME)
    const isHeard = (spot: Spot, time: number) =>
      this.world.guards.some(({ id: other, machine }) => {
        const guard = other === id || machine ? undefined : this.forecast.guardAt(other, time)
        if (guard?.condition !== 'up' || !carries(this.world.mission, spot, guard)) return false
        return Math.hypot(distance(guard, spot), guard.z - heightOf(spot.level)) <= noise + AIMING.spare
      })
    const isAimed = (spot: Spot, time: number) => {
      const guard = this.forecast.guardAt(id, time)
      if (!guard || guard.airlock || distance(guard, spot) > RIFLE.reach - SLACK) return false
      const eye = { ...spot, z: heightOf(spot.level) + EYES.standing }
      return isSeen(spot, eye, { x: guard.x, y: guard.y, z: guard.z + CHEST.standing })
    }
    return {
      lasts: AIMING.seconds,
      finish: (spot, from, to) => {
        let seen = 0
        for (let time = from; time <= Math.min(to, from + 60); time += FRAME) {
          seen = isAimed(spot, time) ? seen + 1 : 0
          if (seen > steps && !isHeard(spot, time)) return time - steps * FRAME
        }
        return null
      },
    }
  }

  private sniping(id: number): Phase {
    return this.aiming(id, NOISE.rifle, (_, eye, guard) => canSee(this.world.mission, eye, guard))
  }

  // Through the inner walls, as long as the marksman or a teammate sees the guard.
  private railing(who: SpecialistKind, id: number): Phase {
    const isWitnessed = (eye: Eye, guard: Eye) =>
      canSee(this.world.mission, eye, guard, sightOf({ kind: who })) ||
      this.world.specialists.some(
        (mate) => mate.kind !== who && mate.condition === 'up' && canSee(this.world.mission, eyeOf(mate), guard, sightOf(mate)),
      )
    return this.aiming(id, NOISE.railgun, (_, eye, guard) => canPierce(this.world.mission, eye, guard) && isWitnessed(eye, guard))
  }

  private escort(who: SpecialistKind, index: number): void {
    this.await(index)
    const objective = this.mission.objectives[index]!
    if (objective.kind !== 'escort') throw new GivenUp('nobody to escort')
    const ward = this.world.wards.find((each) => each.group === objective.group && each.condition === 'up' && !each.safe)
    if (!ward) throw new GivenUp('nobody left to escort')
    const at = { level: ward.level, x: ward.x, y: ward.y }
    const isClose = (spot: Spot) =>
      spot.level === at.level && distance(spot, at) <= ARM_REACH - SLACK && canSee(this.world.mission, chestAt(spot), chestAt(at))
    const seconds = this.world.escorts[objective.group]!.tied ? WARD.untie : WARD.take
    const isDone = () => this.world.escorts[objective.group]!.by === who
    this.act(who, 'escort', { ward: ward.id }, [this.acting(seconds + 0.5, at, isClose), this.resting()], isDone)
  }

  // Waits for the wards who follow to catch up.
  private gather(kind: SpecialistKind): void {
    const started = this.world.time
    const isComing = () => this.ledBy(kind).some((ward) => ward.moving)
    do {
      this.mind(kind)
      this.pass(0.5)
    } while (isComing() && this.world.time < started + PATIENCE)
  }

  private ledBy(kind: SpecialistKind): Ward[] {
    return this.world.wards.filter((ward) => this.world.escorts[ward.group]!.by === kind && isLeadable(ward))
  }

  private refill(who: SpecialistKind, station: number): void {
    const at = this.world.mission.airStations[station]
    if (!at) throw new GivenUp('no air station there')
    const isClose = (spot: Spot) =>
      spot.level === at.level && distance(spot, at) <= ARM_REACH - SLACK && canSee(this.world.mission, chestAt(spot), chestAt(at))
    const phase = { ...this.acting(REFILL_SECONDS, at, isClose), refills: true }
    const isDone = () => {
      const { supply, order, level, x, y } = this.specialist(who)
      return !order && level === at.level && distance({ x, y }, at) <= ARM_REACH && supply >= this.mission.airSupply - 1
    }
    this.act(who, 'refill', { station }, [phase], isDone)
  }

  // Fills up when there is no way with the air left, but one with more.
  private topUp(kind: SpecialistKind, phases: Phase[]): boolean {
    const who = this.specialist(kind)
    if (!this.airless || this.isToppingUp || who.supply >= this.mission.airSupply - 1) return false
    if (!this.planFor({ ...who, supply: this.mission.airSupply }, this.world.time, phases)) return false
    const { airStations } = this.world.mission
    const [nearest] = airStations.map((at, station) => ({ at, station })).sort((a, b) => distance(a.at, who) - distance(b.at, who))
    if (!nearest) return false
    const busy = this.busy
    this.isToppingUp = true
    this.refill(kind, nearest.station)
    this.isToppingUp = false
    this.busy = busy
    return true
  }

  private breach(who: SpecialistKind, panel: number): void {
    const { mission } = this.world
    const found = mission.panels[panel]
    if (!found) throw new GivenUp('no panel there')
    const { level, opening } = found
    const middle = { level, ...lerp(opening.a, opening.b, 0.5) }
    const isClose = (spot: Spot) => spot.level === level && distance(closestOn(opening, spot), spot) <= ARM_REACH - SLACK
    const blown = withBreach(mission, panel)
    const away = this.resting(
      (spot) => (spot.level !== level || distance(spot, middle) > CHARGE.radius + BLAST_SPARE) && !isInVacuum(blown, spot),
    )
    const isSet = () => this.world.breaches.includes(panel) || this.world.charges.some((charge) => charge.panel === panel)
    this.act(who, 'charge', { panel }, [{ ...this.acting(4, middle, isClose), opens: blown }, away], isSet)
    let vented = Number.POSITIVE_INFINITY
    this.walk(who, [away], () => {
      if (vented === Number.POSITIVE_INFINITY && this.world.breaches.includes(panel)) vented = this.world.time + VACUUM.venting
      return this.world.time >= vented && !this.world.doomed.length
    })
  }

  private hack(who: SpecialistKind, device: HackDevice): void {
    const { mission, lockedAirlocks } = this.world
    const target = targetOf(mission, device)
    const at = placeOf(mission, device)
    const aim = () => {
      const camera = 'guard' in target ? this.guard(target.guard)! : null
      return { ...(camera ? { level: camera.level, x: camera.x, y: camera.y } : at), z: camera?.z ?? heightOf(at.level), target }
    }
    const isClose = (spot: Spot) => {
      if (distance(spot, at) > HACK.reach - SLACK) return false
      const standing = { ...this.specialist(who), ...spot, z: heightOf(spot.level), crawling: false, wet: false }
      return isInHackReach(this.world, standing, aim())
    }
    const wasLocked = 'airlock' in device && lockedAirlocks.includes(device.airlock)
    const isDone = () => {
      if ('camera' in device) return this.world.guards.some((guard) => 'guard' in target && guard.id === target.guard && guard.hacked)
      if ('alarm' in device) return this.world.deadAlarms.some(({ alarm }) => alarm === device.alarm)
      if ('lock' in device) return this.world.unlocked.includes(device.lock)
      return this.world.lockedAirlocks.includes(device.airlock) !== wasLocked
    }
    const opens = () => {
      if ('lock' in device) return withUnlocked(mission, device.lock)
      if (!('airlock' in device)) return undefined
      const others = lockedAirlocks.filter((each) => each !== device.airlock)
      return withAirlocks(mission, wasLocked ? others : [...others, device.airlock])
    }
    const phase = { ...this.acting(3.5, at, isClose), upright: true, opens: opens() }
    this.act(who, 'hack', target, [phase, this.resting()], isDone)
  }

  private drown(who: SpecialistKind, id: number): void {
    const pulling: Phase = {
      lasts: 0,
      finish: (spot, from, to) => {
        if (!isInWater(this.mission, spot)) return null
        for (let time = from; time <= Math.min(to, from + 60); time += FRAME) {
          const guard = this.forecast.guardAt(id, time)
          if (guard?.level === spot.level && distance(guard, spot) <= DROWN_REACH - SLACK) return time
        }
        return null
      },
    }
    this.act(who, 'drown', { guard: id }, [pulling], () => this.isDown(id))
  }

  // How long a steak thrown `delay` seconds from now leaves the dog unfound, 0 when it does not put this dog to sleep.
  private quietAfter(id: number, at: Spot, delay: number): number {
    const trial = undisturbed(this.mission, this.world)
    const run = (seconds: number, isOver: () => boolean) => {
      let ticks = 0
      for (; ticks < seconds / TICK_SECONDS && !isOver(); ticks++) trial.step(TICK_SECONDS)
      return ticks * TICK_SECONDS
    }
    run(delay, () => false)
    const dog = trial.guards.find((guard) => guard.id === id)!
    trial.steaks.push({ ...at, dog: null, eaten: 0 })
    trial.step(TICK_SECONDS)
    if (trial.steaks.at(-1)?.dog !== id) return 0
    run(BAIT.asleep, () => dog.condition !== 'up')
    if (dog.condition === 'up') return 0
    const quiet = run(BAIT.watched, () => dog.found)
    return dog.found ? quiet : Number.POSITIVE_INFINITY
  }

  private throwing(at: Spot): Phase {
    const isThere = (spot: Spot) =>
      spot.level === at.level &&
      distance(spot, at) <= STEAK.reach - SLACK &&
      canSee(this.world.mission, { ...spot, z: heightOf(spot.level) + EYES.standing }, { ...at, z: heightOf(at.level) + CHEST.crawling })
    return this.acting(1, at, isThere)
  }

  // Where to throw a steak, the least watched places first.
  private steakSpot(who: SpecialistKind, id: number, least: number): Spot | null {
    const dog = this.guard(id)!
    const steps = Math.floor(STEAK.smell / BAIT.spacing)
    const offsets = Array.from({ length: 2 * steps + 1 }, (_, i) => (i - steps) * BAIT.spacing)
    const watched = (spot: Spot) =>
      [...this.forecast.watchersAt(spot, { crawling: false, uniform: null })].reduce(
        (sum, [watcher, share]) => (watcher === id ? sum : sum + share),
        0,
      )
    const spots = offsets
      .flatMap((dy) => offsets.map((dx) => ({ level: dog.level, x: dog.x + dx, y: dog.y + dy })))
      .filter((spot) => distance(spot, dog) <= STEAK.smell - SLACK)
      .filter((spot) => {
        const free = nearestFree(this.mission, spot)
        return !!free && distance(free, spot) <= SLACK
      })
      .map((spot) => ({ spot, cost: watched(spot), gap: distance(spot, this.specialist(who)) }))
      .sort((a, b) => a.cost - b.cost || a.gap - b.gap)
    let tries = 0
    for (const { spot } of spots) {
      if (tries >= BAIT.tries) break
      const phases = [this.throwing(spot), this.resting()]
      if (!this.planFor(this.specialist(who), this.world.time, phases)) continue
      tries++
      if (this.quietAfter(id, spot, 0) >= least) return spot
    }
    return null
  }

  // The dog walks its round: where there is no good place for a steak, there may be one a moment later.
  private awaitSteakSpot(who: SpecialistKind, id: number, least: number): Spot {
    const started = this.world.time
    let spot = this.steakSpot(who, id, least)
    while (!spot) {
      if (this.world.outcome !== 'playing' || this.world.time > started + BAIT.patience) {
        throw new GivenUp('has nowhere to put the dog to sleep unseen', who)
      }
      for (const { kind } of this.world.specialists) this.hide(kind, 6)
      this.pass(BAIT.again)
      spot = this.steakSpot(who, id, least)
    }
    return spot
  }

  private bait(who: SpecialistKind, index: number, next: Walkthrough): void {
    if (index >= this.mission.dogs.length) throw new GivenUp('no such dog')
    const id = dogIdOf(this.mission, index)
    if (this.isDown(id)) return
    if (!this.specialist(who).supplies.steaks) throw new GivenUp('has no steak left')
    // A dog carried away later may be found in the meantime.
    const least = next.some((step) => 'hide' in step && step.hide === id) ? CARRY_OFF : Number.POSITIVE_INFINITY
    const started = this.world.time
    let spot = this.awaitSteakSpot(who, id, least)
    for (;;) {
      if (this.world.time > started + LIMIT / 4) throw new GivenUp('it never works')
      this.walk(who, [this.throwing(spot), this.resting()], null)
      // The dog and the guards have moved since the spot was chosen.
      if (this.quietAfter(id, spot, this.hand.reaction[1]) >= least && this.click(who, { do: 'steak', target: { at: spot } })) break
      this.mind(who)
      this.pass(1)
      spot = this.awaitSteakSpot(who, id, least)
    }
    const thrown = this.world.time
    while (!this.isDown(id)) {
      if (this.world.outcome !== 'playing') throw new GivenUp(this.world.outcome)
      if (this.world.time > thrown + BAIT.asleep + PATIENCE) throw new GivenUp('the dog never falls asleep')
      for (const { kind } of this.world.specialists) this.hide(kind, 6)
      this.pass(0.25)
    }
  }

  private disable(who: SpecialistKind, device: Device): void {
    const { mission } = this.world
    const target = targetOf(mission, device)
    const camera = 'guard' in target ? this.guard(target.guard) : undefined
    const at = placeOf(mission, device)
    const isClose = (spot: Spot) =>
      spot.level === at.level && distance(spot, at) <= ARM_REACH - SLACK && (!camera || canSee(mission, chestAt(spot), camera))
    const phase = this.acting(3.5, at, isClose)
    const isDone = () => !this.world.targetsFor(who, 'disable').some((each) => JSON.stringify(each.target) === JSON.stringify(target))
    const doing = 'lock' in device ? { ...phase, opens: withUnlocked(mission, device.lock) } : phase
    this.act(who, 'disable', target, [doing, this.resting()], isDone)
  }

  private reachBody(who: SpecialistKind, ability: 'carry' | 'uniform', id: number): void {
    const body = { ...this.guard(id)! }
    const phase = this.acting(1.5, body, (spot) => spot.level === body.level && distance(spot, body) <= ARM_REACH - SLACK)
    const isDone = () => (ability === 'carry' ? this.guard(id)!.carried : this.guard(id)!.stripped)
    this.act(who, ability, { guard: id }, ability === 'carry' ? [phase] : [phase, this.resting()], isDone)
  }

  private guard(id: number) {
    return this.world.guards.find((guard) => guard.id === id)
  }

  private specialist(kind: SpecialistKind): Specialist {
    return this.world.specialists.find((who) => who.kind === kind)!
  }

  private isNear(kind: SpecialistKind, goal: Spot, reach: number): boolean {
    const who = this.specialist(kind)
    return who.level === goal.level && distance(who, goal) <= reach
  }

  private acting(least: number, towards: Spot, isThere: (spot: Spot) => boolean): Phase {
    const seconds = least + this.hand.caution
    return { towards, lasts: seconds, finish: (spot, from, to) => (isThere(spot) && from + seconds <= to ? from + seconds : null) }
  }

  private standing(goal: Spot): Phase {
    const rest = isPeopled(this.mission) ? AMONG.rest : REST
    const { lasts: _, ...phase } = this.acting(rest, goal, (spot) => spot.level === goal.level && distance(spot, goal) <= 0.5)
    return phase
  }

  // Anywhere out of sight for a good while.
  private resting(isFine: (spot: Spot) => boolean = () => true, seconds = REST): Phase {
    const isSafe = (spot: Spot) => isFine(spot) && this.isOutOfReach(spot, CHARGE.radius + BLAST_SPARE, (charge) => this.isFused(charge))
    return { finish: (spot, from, to) => (isSafe(spot) && from + seconds <= to ? from : null) }
  }

  // Goes where the first phase takes place, does it, and starts again when it failed.
  private act(who: SpecialistKind, ability: Ability, target: Target, phases: Phase[], isDone: () => boolean): void {
    const started = this.world.time
    while (!isDone()) {
      if (this.world.outcome !== 'playing') throw new GivenUp(this.world.outcome)
      if (this.world.time > started + LIMIT / 4) throw new GivenUp('it never works')
      this.walk(who, phases, null)
      if (!this.click(who, { do: ability, target })) this.pass(0.5)
      const isBusy = () => this.specialist(who).order !== null && !isDone()
      while (isBusy() && this.world.outcome === 'playing') {
        this.pass(TICK_SECONDS * 2)
        if (this.airless) this.mind(who)
      }
    }
  }

  // Walks until the first phase can start, or until `isOver`.
  private walk(kind: SpecialistKind, phases: Phase[], isOver: (() => boolean) | null): void {
    let lost = 0
    this.busy = kind
    while (this.world.outcome === 'playing') {
      if (isOver?.() && !this.specialist(kind).moving) return
      const who = this.specialist(kind)
      if (who.climbed) {
        this.pass(0.1)
        continue
      }
      const delay = this.delay()
      const now = this.world.time + delay
      const way = this.planFor(who, now, phases)
      if (!way) {
        lost++
        if (lost === 2 && this.topUp(kind, phases)) continue
        if (lost > PATIENCE) throw new GivenUp(this.isShortFor(kind, now, phases) ? 'has not enough air to get there' : 'sees no way', kind)
        this.mind(kind)
        if (!this.retreat(kind, 4)) this.pass(1)
        continue
      }
      lost = 0
      const first = way.filter(({ phase }) => phase === 0)
      const isThere = first.every(({ spot }) => spot.level === who.level && distance(spot, who) < 0.6)
      if (isThere && !isOver) {
        const start = way[first.length]!.time
        // For a moving guard, the moment counts too, as it does for what a crowd does not cover.
        const { towards, lasts } = phases[0]!
        const isEarly = isPeopled(this.mission) && lasts !== undefined && start - now - lasts > 0.6
        if ((towards && !isEarly) || start - now < 0.6) return
        this.mind(kind)
        this.pass(Math.min(0.5, start - now))
        continue
      }
      if (!this.advance(who, first, now, delay, phases) && !this.retreat(kind, 4)) this.pass(0.5)
      this.mind(kind)
    }
  }

  private planFor(who: Specialist, time: number, phases: Phase[], ahead = false): Waypoint[] | null {
    if (!this.forecast.holds(this.world)) this.forecast = new Forecast(this.mission, this.world, this.hand.caution)
    const followers = this.ledBy(who.kind).map(({ level, x, y }) => ({ level, x, y }))
    // A uniform does not cover the wards who follow.
    const uniform = who.carrying === null && !followers.length ? who.uniform : null
    const walker = { ...who, carrying: who.carrying !== null, uniform, followers }
    return planWalk(this.world.mission, this.forecast, { ...walker, ways: waysOf(who) }, time, phases, ahead)
  }

  private isShortFor(kind: SpecialistKind, time: number, phases: Phase[]): boolean {
    return this.airless && !!this.planFor({ ...this.specialist(kind), supply: Number.POSITIVE_INFINITY }, time, phases)
  }

  private isInside(spot: Spot): boolean {
    return !isInVacuum(this.world.mission, spot)
  }

  private takeCover(kind: SpecialistKind): void {
    const who = this.specialist(kind)
    // Where no room can be reached, they stay: the air tells whether that was a mistake.
    if (!this.airless || this.isInside(who) || !this.planFor(who, this.world.time, [this.shelters[0]!])) return
    this.walk(kind, [this.shelters[0]!], () => this.isInside(this.specialist(kind)))
  }

  // Whether the air left calls them back inside.
  private isShort(who: Specialist): boolean {
    if (!this.airless || this.isInside(who)) return false
    const away = secondsToAir(this.world.mission, who, waysOf(who)) + HOMEWARD
    return who.supply - breathRate(who.kind) * away < floorAir(this.mission)
  }

  // What is left of their air after some time at a spot.
  private supplyAfter({ kind }: Specialist, spot: Spot, supply: number, seconds: number): number {
    return this.airless && !this.isInside(spot) ? supply - breathRate(kind) * seconds : supply
  }

  // The next click along a way: as far as one order goes without being noticed. Returns whether there was something to do or to wait for.
  private advance(who: Specialist, way: Waypoint[], now: number, delay: number, phases: Phase[]): boolean {
    const latest = this.hand.reaction[1]
    const goesOn = (spot: Spot, crawling: boolean, time: number, supply = who.supply) =>
      this.planFor({ ...who, ...spot, crawling, supply: this.supplyAfter(who, spot, supply, 2 * latest) }, time + 2 * latest, phases, true) !== null // biome-ignore format: a call
    const change = way.findIndex(({ crawling }) => crawling !== who.crawling)
    const walked = change < 0 ? way : way.slice(0, change)
    let tries = 0
    let risky: Spot | null = null
    for (let i = walked.length - 1; i > 0 && tries < 4; i = i > 24 ? i - 4 : i - 1) {
      const { spot, time } = walked[i]!
      if (spot.level === who.level && distance(spot, who) < 0.3) break
      const to = this.aimAt(spot, i === way.length - 1)
      const arrival = this.stroll(who, to, now, time)
      if (arrival === null) continue
      tries++
      if (!goesOn(to, who.crawling, arrival.time, arrival.supply)) {
        risky ??= to
        continue
      }
      return this.send(who.kind, to, delay)
    }
    // Better to go back than to be caught here, and better to go on than to stay.
    const notice = isPeopled(this.mission) ? AMONG.notice : 5
    if (risky && !this.isCalm(who, who.crawling, notice)) return this.retreat(who.kind, notice) || this.send(who.kind, risky, delay)
    const leaves = way.find(({ spot }) => spot.level !== who.level || distance(spot, who) >= 0.3)
    if (change >= 0 && (!leaves || change <= way.indexOf(leaves))) {
      const wait = way[change]!.time - POSTURE_LEAD - now
      if (wait > 0) this.pass(Math.min(wait, 1))
      else if (!goesOn(who, !who.crawling, now)) return false
      else this.click(who.kind, { do: 'crawl' }, delay)
      return true
    }
    if (!leaves || leaves.time - now < 1.5) return false
    this.pass(0.25)
    return true
  }

  private send(kind: SpecialistKind, to: Spot, delay: number): boolean {
    this.pass(delay)
    this.click(kind, { do: 'walk', to, running: false }, 0)
    return this.arrive(kind)
  }

  private retreat(kind: SpecialistKind, notice: number): boolean {
    return this.hide(kind, notice) && this.arrive(kind)
  }

  private arrive(kind: SpecialistKind): boolean {
    const forecast = this.forecast
    while (this.specialist(kind).moving && this.world.outcome === 'playing' && forecast.holds(this.world)) {
      this.mind(kind)
      this.pass(0.25)
    }
    return true
  }

  private isCalm(who: Specialist, crawling: boolean, seconds: number): boolean {
    const { time } = this.world
    const lasts = (spot: Spot, look: Look) => this.forecast.safeAt(spot, look).some(({ from, to }) => time >= from && time + seconds <= to)
    return (
      lasts(who, { ...lookOf(who), crawling: crawling || who.wet }) &&
      this.ledBy(who.kind).every((ward) => lasts(ward, { crawling, uniform: null }))
    )
  }

  // When an order given now gets there and the air left then, null when someone would notice on the way or before the moment planned there,
  // or when too little air would be left.
  private stroll(who: Specialist, goal: Spot, now: number, until: number): { time: number; supply: number } | null {
    const body = structuredClone(who)
    if (!sendTo(this.world.mission, body, goal, waysOf(who))) return null
    const { swims } = waysOf(who)
    const look = lookOf(who)
    // Late already: they leave with no margin, unless a guard sees them anyway.
    const late = !this.forecast.isSafe(who, look, now)
    const seen = late && !this.forecast.isSafe(who, look, now, true)
    let arrival = now
    let { supply } = who
    for (let time = now + FRAME; body.legs.length || time < Math.max(until, arrival + this.hand.reaction[1]); time += FRAME) {
      if (body.legs.length) arrival = time
      const walker = { ...body, running: false }
      advance(body, isBlended(this.world.mission, walker, time) ? CROWD.speed : paceOf(walker), FRAME)
      if (swims) body.wet = isInWater(this.world.mission, body)
      if (time > now + 90) return null
      // Nobody is seen inside an airlock, and they breathe there.
      if (inAirlock(body)) continue
      supply = this.supplyAfter(body, body, supply, FRAME)
      const isLeaving = late && time < now + 1.5
      if (!(seen && isLeaving) && !this.forecast.isSafe(body, lookOf(body), time, isLeaving)) return null
    }
    if (this.airless && !this.leavesEnough(who, body, supply)) return null
    return { time: Math.max(arrival, until), supply }
  }

  // Whether the way back to air stays open, or gets no longer for who is already short.
  private leavesEnough(who: Specialist, goal: Spot, supply: number): boolean {
    const margin = (spot: Spot, air: number) => air - breathRate(who.kind) * secondsToAir(this.world.mission, spot, waysOf(who))
    return supply >= leastAir(this.mission) && margin(goal, supply) >= Math.min(floorAir(this.mission), margin(who, who.supply)) - 1e-9
  }

  // Looks after those who are not busy.
  private mind(busy: SpecialistKind): void {
    for (const { kind } of this.world.specialists) if (kind !== busy) this.hide(kind, 6)
  }

  // Has someone lie down or move away when a guard is about to see them. Returns whether it took a click.
  private hide(kind: SpecialistKind, notice: number): boolean {
    if (!this.forecast.holds(this.world)) this.forecast = new Forecast(this.mission, this.world, this.hand.caution)
    const who = this.specialist(kind)
    const { time } = this.world
    if (who.condition !== 'up' || who.legs.length || who.order) return false
    const short = this.isShort(who)
    const doomed = !this.isOutOfReach(who, CHARGE.radius + BLAST_SPARE / 2, (charge) => this.isFused(charge))
    if (!short && !doomed && this.isCalm(who, who.crawling, notice)) return false
    if (!short && !doomed && !isLow(who) && who.carrying === null && this.isCalm(who, true, REST)) return this.click(kind, { do: 'crawl' })
    const way = this.shelters.reduce<Waypoint[] | null>((found, shelter) => found ?? this.planFor(who, time + 0.4, [shelter]), null) // biome-ignore format: a search
    if (!way) return false
    const change = way.findIndex(({ crawling }) => crawling !== who.crawling)
    if (change === 1) return this.click(kind, { do: 'crawl' })
    const walked = change < 0 ? way : way.slice(0, change)
    const reached = walked.slice(1).flatMap(({ spot, time: until }) => {
      const arrival = this.stroll(who, spot, time + 0.4, until)
      return arrival === null ? [] : [{ spot, arrival }]
    })
    const goesOn = ({ spot, arrival }: (typeof reached)[number]) => {
      const supply = this.supplyAfter(who, spot, arrival.supply, 2 * this.hand.reaction[1])
      return this.planFor({ ...who, ...spot, supply }, arrival.time + 2 * this.hand.reaction[1], [this.shelters.at(-1)!], true) !== null
    }
    const last = reached.findLast(goesOn) ?? reached.at(-1) ?? walked[1]
    return !!last && this.click(kind, { do: 'walk', to: last.spot, running: false })
  }

  private aimAt({ level, x, y }: Spot, careful: boolean): Spot {
    const reach = careful ? Math.min(this.hand.aim, 0.2) : this.hand.aim
    const off = () => (this.random() * 2 - 1) * reach
    const round = (value: number, most: number) => Math.round(Math.max(0, Math.min(most, value)) * 100) / 100
    return { level, x: round(x + off(), this.mission.width), y: round(y + off(), this.mission.height) }
  }

  private delay(): number {
    const [least, most] = this.hand.reaction
    return least + this.random() * (most - least)
  }

  private click(who: SpecialistKind, command: Command, delay = this.delay()): boolean {
    this.pass(delay)
    if (!this.world.order(who, command)) return false
    this.clicks.push({ tick: this.tick, who, command })
    this.world.specialists.find(({ kind }) => kind === who)!.moving ||= command.do === 'walk'
    return true
  }

  private pass(seconds: number): void {
    for (let left = seconds; left > 1e-6 && this.world.outcome === 'playing'; left -= TICK_SECONDS) {
      this.world.step(TICK_SECONDS)
      this.tick++
      if (this.airless) this.checkAir()
    }
    const down = this.world.specialists.find(({ condition }) => condition !== 'up')
    if (down) throw new GivenUp('is down', down.kind)
    if (this.world.time > LIMIT) throw new GivenUp('takes too long')
    if (Date.now() > this.deadline) throw new GivenUp('out of time')
  }

  // A game counts as won only if nobody ever ran short of air.
  private checkAir(): void {
    for (const { kind, supply } of this.world.specialists) {
      this.lowest[kind] = Math.min(supply, this.lowest[kind] ?? supply)
      if (supply < leastAir(this.mission) - 1e-6) throw new GivenUp('is short of air', kind)
    }
  }

  failed(reason: string, kind = this.busy): Failure {
    const { level, x, y, supply } = this.specialist(kind)
    const dead = this.world.wards.find(({ condition }) => condition === 'dead')
    const ward = dead && { id: dead.id, group: dead.group, at: { level: dead.level, x: dead.x, y: dead.y } }
    return { reason, step: this.step, who: kind, at: { level, x, y }, ...(this.airless && { air: supply }), ...(ward && { ward }) }
  }
}

const POSTURE_LEAD = 0.8

export const playThrough = (mission: Mission, steps: Walkthrough, hand: Hand, seed = 1): Playthrough => {
  const player = new Player(mission, new World(mission), hand, seed)
  const { world, clicks, lowest } = player
  try {
    player.play(steps)
    return { world, clicks, lowest, failure: world.outcome === 'won' ? null : player.failed(world.outcome) }
  } catch (error) {
    if (!(error instanceof GivenUp)) throw error
    return { world, clicks, lowest, failure: player.failed(error.message, error.who) }
  }
}

// Gives the same orders again, at the same moments.
export const replay = (mission: Mission, clicks: Click[]): World => {
  const world = new World(mission)
  let tick = 0
  for (const { tick: when, who, command } of clicks) {
    for (; tick < when; tick++) world.step(TICK_SECONDS)
    world.order(who, command)
  }
  // A timed charge may be awaited long after the last order.
  const isFused = mission.events.some(({ effects }) => effects.some(({ kind }) => kind === 'fuse'))
  const seconds = isFused ? LIMIT : 60
  for (let i = 0; i < seconds / TICK_SECONDS && world.outcome === 'playing'; i++) world.step(TICK_SECONDS)
  return world
}
