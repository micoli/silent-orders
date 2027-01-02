import { distance, insidePolygon } from '../geometry/polygon'
import {
  airlocksOf,
  blownOf,
  type Cut,
  carries,
  compartmentAt,
  isInVacuum,
  type Link,
  type Mission,
  needsSuit,
  pointsOf,
  withAirlocks,
  withBlown,
  withBreach,
  withCut,
  withUnlocked,
} from '../mission/compile'
import type { Effect } from '../mission/events'
import { isTimed } from '../mission/events'
import type { SpecialistKind, Spot } from '../mission/schema'
import { groundNear, isInWater, nearestFree } from '../space/path'
import { canSee, type Eye } from '../space/sight'
import { advance, approach, type Body, halt, heightOf, inAirlock, isBoundFor, isTaken, near, sendTo, spotOf } from './body'
import type { Ability, Command } from './commands'
import { isBlended } from './crowd'
import { type Steak, stepSteaks } from './dog'
import { type EventState, isRevealed, isWinPending, movedExtraction, newEvents, stepEvents } from './events'
import { type Guard, guardsOf, isDog, newGuard, zoneOf } from './guard'
import { hear, hearSteps, startSearch, stepGuard } from './guardMind'
import { type Loot, lootOf } from './loot'
import { stepMachine } from './machineMind'
import { type Candidate, candidatesFor, hurtGuard, isAble, isPossible, isProspect, prospectsFor, pursue } from './orders'
import {
  aheadUntil,
  canFollow,
  emptyPlan,
  isAhead,
  isFinished,
  isLadenAfter,
  isStep,
  MAX_STEPS,
  mayFell,
  mayTie,
  mayYield,
  type Plan,
  type PlanItem,
  planFromPrepared,
  renewed,
  type Step,
  startable,
  stepsOf,
  stopped,
  withCommand,
  without,
  withRendezvous,
  withState,
  withStep,
} from './plan'
import {
  AIR,
  ALARM_SECONDS,
  CHARGE,
  CHEST,
  CROWD,
  DOWN_SECONDS,
  FOLLOW_SECONDS,
  FORGET_SECONDS,
  FOUND_SECONDS,
  GRENADE,
  MEMORY_SECONDS,
  NOISE,
  STUN_SECONDS,
  TRAP_REACH,
  VACUUM,
} from './rules'
import { chestOf, eyeOf, isLow, isUnderWater, lieBack, newSpecialist, paceOf, type Specialist, sightOf, waysOf } from './specialist'
import { closestOnVehicle, seatCrew, stepOff, type Vehicle, vehiclesOf } from './vehicle'
import { stepVehicle } from './vehicleMind'
import { type Escort, escortsOf, isEscortLost, isExposed, isLedBy, release, settleWards, stepWards, type Ward, wardsOf } from './ward'

export type Outcome = 'playing' | 'won' | 'lost'

type High = Spot & { z: number }

export interface Shot {
  from: High
  to: High
  weapon: 'pistol' | 'rifle'
  age: number
}

export interface Noise extends High {
  radius: number
  age: number
}

export interface Blast extends High {
  radius: number
  age: number
}

// What a specialist just looted, for their player to be told.
export interface Find extends Loot {
  by: SpecialistKind
  age: number
}

export interface Grenade {
  from: High
  to: Spot
  // Seconds before it goes off.
  left: number
}

// Set on the target of an objective or on a hull panel.
export interface Charge extends Spot {
  objective?: number
  panel?: number
  left: number
  // Waits for the order to fire.
  held?: boolean
  // Waits for an event to arm its fuse.
  timed?: boolean
}

// A guard without a suit whose compartment was breached.
export interface Doomed {
  guard: number
  left: number
}

export interface Hologram extends Spot {
  // Seconds it still stands.
  left: number
}

export interface DeadAlarm {
  // Its place among the alarms of the mission.
  alarm: number
  // Whether a guard found out.
  known: boolean
}

// What the team knows of a guard: where they are, or where they were last seen.
export interface Sighting extends High {
  facing: number
  visible: boolean
  // When the guard was last in sight.
  since: number
}

const HEAD = 1.7
const SHOULDER = 0.3
const SHOT_SECONDS = 0.15
const NOISE_SECONDS = 0.6
const BLAST_SECONDS = 0.5
const FOOTSTEP_SECONDS = 0.3

const aged = <T extends { age: number }>(events: T[], seconds: number, last: number) =>
  events.filter((event) => (event.age += seconds) < last)

const newWatch = (mission: Mission) => {
  const watch = { guards: guardsOf(mission), vehicles: vehiclesOf(mission.vehicles) }
  for (const vehicle of watch.vehicles) seatCrew(vehicle, watch.guards)
  return watch
}

const newState = (mission: Mission, seed: number) => ({
  seed,
  specialists: mission.team.map(({ specialist, start, supplies }) =>
    newSpecialist(specialist, start, supplies, mission.airSupply, mission.era),
  ),
  ...newWatch(mission),
  wards: wardsOf(mission),
  escorts: escortsOf(mission),
  // One flag per objective of the mission.
  done: mission.objectives.map(() => false),
  events: newEvents(mission),
  cuts: [] as Cut[],
  // By their place among the locks of the mission.
  unlocked: [] as number[],
  deadAlarms: [] as DeadAlarm[],
  // By their place among the airlocks of the mission.
  lockedAirlocks: [] as number[],
  holograms: [] as Hologram[],
  // Where a pulse just went off.
  pulses: [] as Blast[],
  // By their place among the panels of the mission.
  breaches: [] as number[],
  doomed: [] as Doomed[],
  traps: [] as Spot[],
  charges: [] as Charge[],
  grenades: [] as Grenade[],
  steaks: [] as Steak[],
  shots: [] as Shot[],
  noises: [] as Noise[],
  blasts: [] as Blast[],
  finds: [] as Find[],
  plan: emptyPlan(),
  sightings: [] as [number, Sighting][],
  time: 0,
  // Seconds spent looking at the map before the first order, which count for nothing.
  studied: 0,
  alerts: 0,
  alarms: 0,
  // Seconds during which the last alarm still rings.
  alarmLeft: 0,
  killed: 0,
  stunned: 0,
  // How many times the players saved.
  saves: 0,
  outcome: 'playing' as Outcome,
  nextGuard: 0,
  footstep: 0,
})

// All that changes during a mission, as plain data.
export type WorldState = ReturnType<typeof newState>

// Plans once held a single command per specialist.
type OlderState = WorldState & { prepared?: Partial<Record<SpecialistKind, Command>> }

// The authoritative state of a mission and its rules.
export class World {
  readonly specialists!: Specialist[]
  guards!: Guard[]
  vehicles!: Vehicle[]
  wards!: Ward[]
  escorts!: Escort[]
  done!: boolean[]
  events!: EventState[]
  cuts!: Cut[]
  unlocked!: number[]
  deadAlarms!: DeadAlarm[]
  lockedAirlocks!: number[]
  holograms!: Hologram[]
  pulses!: Blast[]
  breaches!: number[]
  doomed!: Doomed[]
  traps!: Spot[]
  charges!: Charge[]
  grenades!: Grenade[]
  steaks!: Steak[]
  shots!: Shot[]
  noises!: Noise[]
  blasts!: Blast[]
  finds!: Find[]
  plan!: Plan
  readonly sightings = new Map<number, Sighting>()
  private readonly original: Mission
  time!: number
  studied!: number
  alerts!: number
  alarms!: number
  alarmLeft!: number
  killed!: number
  stunned!: number
  saves!: number
  outcome!: Outcome
  private seed!: number
  private nextGuard!: number
  private footstep!: number

  constructor(
    // Replaced when a fence is cut, a door unlocked, an airlock locked, a panel or a wall blown.
    public mission: Mission,
    seed = 1,
    saved?: WorldState,
  ) {
    this.original = mission
    this.adopt(saved ?? newState(mission, seed))
    if (saved) return
    this.nextGuard = this.guards.length
    this.look()
  }

  // `mission` as compiled, without the fences cut, the doors unlocked, the airlocks locked, the panels and the walls blown since.
  static restore(mission: Mission, saved: WorldState): World {
    return new World(mission, 0, structuredClone(saved))
  }

  // Becomes the world a state was taken from. The state is not to be used by anyone else afterwards.
  adopt({ sightings, prepared, ...state }: OlderState): void {
    const openings = this.openings
    Object.assign(this, state)
    // Older saves know nothing of tied guards, vehicles, machines, locks and dead alarms, nor of swimming, gags and loot.
    this.plan = state.plan ? { ...emptyPlan(), ...state.plan } : planFromPrepared(prepared)
    this.unlocked = state.unlocked ?? []
    this.deadAlarms = state.deadAlarms ?? []
    this.breaches = state.breaches ?? []
    this.lockedAirlocks = state.lockedAirlocks ?? []
    this.holograms = state.holograms ?? []
    this.pulses = state.pulses ?? []
    this.doomed = state.doomed ?? []
    this.steaks = state.steaks ?? []
    // A save may predate events added to its mission since.
    this.events = newEvents(this.original).map((unfired, i) => state.events?.[i] ?? unfired)
    this.finds = state.finds ?? []
    for (const who of this.specialists) {
      const given = this.original.team.find(({ specialist }) => specialist === who.kind)?.supplies
      const supply = who.supply ?? this.original.airSupply
      const suitlessUniform = who.suitlessUniform ?? false
      Object.assign(who, { wet: who.wet ?? false, air: who.air ?? AIR.seconds, supply, suitlessUniform, loot: lootOf(who.kind, given) })
    }
    this.vehicles = state.vehicles ?? []
    this.wards = state.wards ?? wardsOf(this.original)
    this.escorts = state.escorts ?? escortsOf(this.original)
    this.guards = state.guards.map((guard) => ({
      ...guard,
      tied: guard.tied ?? false,
      gagged: guard.gagged ?? false,
      looted: guard.looted ?? false,
      cryIn: guard.cryIn ?? 0,
      untying: guard.untying ?? 0,
      machine: guard.machine ?? false,
      suit: guard.suit ?? (guard.reinforcement ? !!this.original.airRooms : needsSuit(this.original, guard.patrol ?? [])),
      sweep: guard.sweep ?? 0,
      jaded: guard.jaded ?? 0,
      hacked: guard.hacked ?? false,
      blind: guard.blind ?? 0,
      ride: guard.ride ?? null,
    }))
    this.sightings.clear()
    // Older saves do not tell when guards were seen.
    for (const [id, sighting] of sightings) this.sightings.set(id, { ...sighting, since: sighting.since ?? state.time })
    if (this.openings !== openings) this.rebuild()
  }

  private rebuild(): void {
    const unlocked = this.unlocked.reduce(withUnlocked, this.cuts.reduce(withCut, this.original))
    const opened = blownOf(this.original, this.done).reduce(withBlown, this.breaches.reduce(withBreach, unlocked))
    const locked = this.lockedAirlocks.length ? withAirlocks(opened, this.lockedAirlocks) : opened
    const extraction = movedExtraction(this.original, this.events)
    this.mission = extraction ? { ...locked, extraction } : locked
  }

  // Tells apart two states of the map.
  private get openings(): string {
    const fired = this.events?.map((event) => event.fired) ?? []
    return JSON.stringify([
      this.cuts ?? [],
      this.unlocked ?? [],
      this.breaches ?? [],
      this.lockedAirlocks ?? [],
      fired,
      blownOf(this.original, this.done ?? []),
    ])
  }

  save(): WorldState {
    const { mission: _, original: __, sightings, ...state } = this
    return structuredClone({ ...state, sightings: [...sightings] }) as unknown as WorldState
  }

  // Drawn from a seed kept with the state, so that a round can be replayed.
  random(): number {
    this.seed = (this.seed + 0x6d2b79f5) | 0
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  // Since the first order.
  get played(): number {
    return this.time - this.studied
  }

  // The extraction stays closed while a guard is after someone.
  get sealed(): boolean {
    return this.guards.some(({ condition, state, machine }) => !machine && condition === 'up' && (state === 'alert' || state === 'search'))
  }

  isDone(objective: number): boolean {
    return this.mission.objectives[objective]!.kind === 'quiet' ? this.alarms === 0 : this.done[objective]!
  }

  // Whether the players know of an objective.
  isShown(objective: number): boolean {
    return !this.mission.objectives[objective]!.hidden || isRevealed(this.mission, this.events, objective)
  }

  apply(effect: Effect): void {
    switch (effect.kind) {
      case 'convoy': {
        const vehicle = this.vehicles[effect.vehicle]
        if (vehicle) vehicle.away = false
        break
      }
      case 'deadline':
        if (!this.isDone(effect.objective)) this.outcome = 'lost'
        break
      case 'reinforcements':
        this.callIn(effect.count, effect.focus, true)
        break
      case 'relief': {
        const guard = this.guards.find(({ id }) => id === effect.guard)
        if (!guard) break
        halt(guard)
        Object.assign(guard, { patrol: effect.patrol, stop: 0, wait: 0, leader: null })
        approach(this.mission, guard, effect.patrol[0]!)
        break
      }
      case 'extraction':
        this.rebuild()
        break
      case 'rearm':
        this.deadAlarms = this.deadAlarms.filter(({ alarm }) => alarm !== effect.alarm)
        this.unlocked = this.unlocked.filter((lock) => lock !== effect.lock)
        this.rebuild()
        if (effect.lock !== undefined) this.turnBack(() => true)
        break
    }
  }

  // Asks a specialist for something now, which takes them out of the plan under way. Returns whether they can try.
  order(kind: SpecialistKind, command: Command): boolean {
    if (!this.begin(kind, command)) return false
    if (this.plan.running) this.plan = without(this.plan, (item) => isStep(item) && item.kind === kind)
    return true
  }

  // Adds a step to the plan, at the end unless told after which item.
  prepare(kind: SpecialistKind, command: Command, after: number | null = null): boolean {
    const current = isFinished(this.plan) ? renewed(this.plan) : this.plan
    const ahead = stepsOf(current, kind).filter(isAhead)
    if (ahead.length >= MAX_STEPS) return false
    const plan = withStep(current, kind, command, after)
    if (!this.isSensible(plan, this.plan.nextId)) return false
    this.plan = plan
    return true
  }

  // Changes what a step that has not started aims at.
  retarget(kind: SpecialistKind, id: number, command: Command): boolean {
    if (!this.readyStep(kind, id)) return false
    const plan = withCommand(this.plan, id, command)
    if (!this.isSensible(plan, id)) return false
    this.plan = plan
    return true
  }

  forget(kind: SpecialistKind, id: number): boolean {
    if (!this.readyStep(kind, id)) return false
    this.plan = without(this.plan, (item) => item.id === id)
    return true
  }

  forgetAll(kinds: SpecialistKind[]): void {
    this.plan = without(this.plan, (item) => isStep(item) && item.state === 'ready' && kinds.includes(item.kind))
  }

  meet(after: number | null = null): boolean {
    const plan = withRendezvous(this.plan, after)
    if (plan) this.plan = plan
    return plan !== null
  }

  unmeet(id: number): boolean {
    if (!this.plan.items.some((item) => item.id === id && !isStep(item))) return false
    this.plan = without(this.plan, (item) => item.id === id)
    return true
  }

  launch(): boolean {
    if (this.outcome !== 'playing' || this.plan.running || !stepsOf(this.plan).some(isAhead)) return false
    this.plan = { ...this.plan, running: true, failed: null }
    this.stepPlan()
    return true
  }

  // Makes a finished plan ready to be launched again.
  keepPlan(): boolean {
    if (!isFinished(this.plan)) return false
    this.plan = renewed(this.plan)
    return true
  }

  // All the plan, to be given to another attempt at the mission.
  get wholePlan(): PlanItem[] {
    return renewed(this.plan).items
  }

  // Takes up a plan from another attempt.
  takeUp(items: PlanItem[]): void {
    this.plan = { ...emptyPlan(), items: structuredClone(items), nextId: Math.max(-1, ...items.map(({ id }) => id)) + 1 }
  }

  discardPlan(): boolean {
    if (!isFinished(this.plan)) return false
    this.plan = without(this.plan, () => true)
    return true
  }

  // What is under way comes to its end, and nothing else starts.
  stop(): void {
    if (this.plan.running) this.plan = stopped(this.plan)
  }

  // Whether a step could be added after an item of the plan, whatever it aims at.
  canPlan(kind: SpecialistKind, action: Command['do'], after: number | null): boolean {
    const who = this.ready(kind)
    if (!who || stepsOf(this.plan, kind).filter(isAhead).length >= MAX_STEPS) return false
    return canFollow(who, this.mission.era, this.actionsUntil(kind, after), action, isLedBy(this, kind))
  }

  // Whether a specialist will be carrying a body by then.
  isLadenAfter(kind: SpecialistKind, after: number | null): boolean {
    return isLadenAfter(this.specialist(kind)!, this.actionsUntil(kind, after))
  }

  // The steps that cannot work out, even if all those before do.
  get hopeless(): number[] {
    return stepsOf(this.plan)
      .filter(({ id, command, state }) => state === 'ready' && !(this.isSensible(this.plan, id) && this.mayFindBody(command)))
      .map(({ id }) => id)
  }

  can(kind: SpecialistKind, ability: Ability): boolean {
    const who = this.ready(kind)
    return !!who && isAble(this, who, ability)
  }

  targetsFor(kind: SpecialistKind, ability: Ability): Candidate[] {
    const who = this.ready(kind)
    return who ? candidatesFor(this, who, ability) : []
  }

  // What a step of the plan can aim at.
  prospectsFor(ability: Ability): Candidate[] {
    return prospectsFor(this, ability)
  }

  // Sends a specialist as close as possible to a spot and returns where they will stop, or null when nowhere can be reached.
  walkTo(kind: SpecialistKind, spot: Spot, running = false): Spot | null {
    const who = this.ready(kind)
    const goal = who && nearestFree(this.mission, spot, waysOf(who))
    if (!who || !goal || !this.send(who, goal)) return null
    lieBack(who)
    Object.assign(who, { order: null, worked: 0, running: running && who.carrying === null, waiting: false })
    if (who.running) who.crawling = false
    return goal
  }

  // Whether `walkTo` would succeed, without moving anyone.
  canWalkTo(kind: SpecialistKind, spot: Spot): boolean {
    const who = this.ready(kind)
    const goal = who && nearestFree(this.mission, spot, waysOf(who))
    return !!who && !!goal && sendTo(this.mission, { ...who }, goal, waysOf(who))
  }

  // Whether a walk to this spot can be a step of a plan.
  canPlanWalkTo(kind: SpecialistKind, spot: Spot): boolean {
    return nearestFree(this.mission, spot, waysOf({ kind, carrying: null })) !== null
  }

  send(who: Specialist, goal: Spot): boolean {
    // Whoever is after a guard on the bank does not show themself there.
    if (who.wet && who.order?.do === 'drown' && sendTo(this.mission, who, goal, { ...waysOf(who), afloat: true })) return true
    return sendTo(this.mission, who, goal, waysOf(who))
  }

  toggleCrawl(kind: SpecialistKind): boolean {
    const who = this.ready(kind)
    if (!who || who.carrying !== null) return false
    if (who.wet && !who.crawling && who.air < AIR.least) return false
    who.crawling = !who.crawling
    who.rose = false
    who.running = false
    who.waiting = false
    return true
  }

  step(seconds: number): void {
    if (this.outcome !== 'playing') return
    this.time += seconds
    if (this.specialists.every(({ waiting }) => waiting)) this.studied += seconds
    this.alarmLeft = Math.max(0, this.alarmLeft - seconds)
    this.shots = aged(this.shots, seconds, SHOT_SECONDS)
    this.noises = aged(this.noises, seconds, NOISE_SECONDS)
    this.blasts = aged(this.blasts, seconds, BLAST_SECONDS)
    this.finds = aged(this.finds, seconds, FOUND_SECONDS)
    this.pulses = aged(this.pulses, seconds, BLAST_SECONDS)
    this.holograms = this.holograms.filter((hologram) => (hologram.left -= seconds) > 0)
    this.stepPlan()
    for (const who of this.specialists) this.stepSpecialist(who, seconds)
    stepWards(this, seconds)
    this.stepNoise(seconds)
    this.stepDevices(seconds)
    stepSteaks(this)
    for (const vehicle of this.vehicles) stepVehicle(this, vehicle, seconds)
    for (const guard of [...this.guards]) (guard.machine ? stepMachine : stepGuard)(this, guard, seconds)
    this.guards = this.guards.filter((guard) => !this.hasLeft(guard))
    this.look()
    stepEvents(this)
    this.settle()
  }

  hurtWard(ward: Ward, damage: number): void {
    ward.health = Math.max(0, ward.health - damage)
    if (ward.health > 0 || ward.condition !== 'up') return
    ward.condition = 'dead'
    halt(ward)
  }

  // A lack of air does not interrupt what someone is doing, or they could never fill up.
  hurt(target: Specialist, damage: number, interrupts = true): void {
    target.health = Math.max(0, target.health - damage)
    if (interrupts) target.worked = 0
    if (target.health > 0 || target.condition !== 'up') return
    this.putDown(target)
    if (target.wet) Object.assign(target, groundNear(this.mission, target), { wet: false })
    Object.assign(target, { condition: 'down', downLeft: DOWN_SECONDS, order: null, running: false, crawling: false })
    halt(target)
  }

  fell(guard: Guard, condition: 'stunned' | 'dead'): void {
    if (guard.machine) guard.z = guard.kind === 'drone' ? heightOf(guard.level) : guard.z
    else if (condition === 'dead') this.killed++
    else this.stunned++
    stepOff(this, guard)
    halt(guard)
    Object.assign(guard, {
      condition,
      wakesIn: STUN_SECONDS,
      detection: 0,
      errand: null,
      state: 'calm',
      found: false,
      moving: false,
      cryIn: 0,
      untying: 0,
    })
  }

  // A tied guard only gets their voice back, even on a shoulder.
  wake(guard: Guard): void {
    if (guard.tied) {
      guard.condition = 'crying'
      guard.cryIn = 0
      return
    }
    const carrier = this.specialists.find(({ carrying }) => carrying === guard.id)
    if (carrier) this.putDown(carrier)
    guard.condition = 'up'
    startSearch(this, guard, guard)
  }

  untie(guard: Guard): void {
    guard.tied = false
    guard.gagged = false
    this.wake(guard)
  }

  // Sees through a disguise: the uniform is of no use any more.
  expose(who: Specialist): void {
    who.uniform = null
    who.exposure = 0
  }

  // Whether someone is already going through an airlock.
  isBusy(link: Link): boolean {
    const alive = this.specialists.filter(({ condition }) => condition !== 'dead')
    return (
      isTaken(link, alive) ||
      isTaken(
        link,
        this.guards.filter(({ condition }) => condition === 'up'),
      )
    )
  }

  // Heard through walls, by whoever is close enough in three dimensions and shares the air of the source, if the mission has a vacuum.
  makeNoise(source: High, radius: number): void {
    this.noises.push({ ...spotOf(source), z: source.z, radius, age: 0 })
    for (const guard of this.guards) {
      if (guard === source || Math.hypot(distance(guard, source), guard.z - source.z) > radius) continue
      if (!carries(this.mission, source, guard)) continue
      hear(this, guard, source)
    }
  }

  ringAlarm({ focus }: Pick<Guard, 'focus'>): void {
    this.alarms++
    this.alarmLeft = ALARM_SECONDS
    const { reinforcements } = this.mission
    if (!reinforcements || this.guards.some(({ reinforcement, scripted }) => reinforcement && !scripted)) return
    this.callIn(reinforcements.count, focus)
  }

  private callIn(count: number, focus: Spot, scripted = false): void {
    const { reinforcements } = this.mission
    if (!reinforcements) return
    for (let i = 0; i < count; i++) {
      const called = newGuard(this.nextGuard++, 'patroller', [{ ...reinforcements.entry, wait: 0 }])
      called.reinforcement = true
      if (scripted) called.scripted = true
      called.suit = !!this.mission.airRooms
      this.guards.push(called)
      startSearch(this, called, focus)
    }
  }

  // Locks an airlock, or unlocks it when it already is. Whoever is inside finishes crossing.
  toggleAirlock(airlock: number): void {
    const isLocking = !this.lockedAirlocks.includes(airlock)
    this.lockedAirlocks = isLocking ? [...this.lockedAirlocks, airlock] : this.lockedAirlocks.filter((each) => each !== airlock)
    this.mission = withAirlocks(this.mission, this.lockedAirlocks)
    const link = airlocksOf(this.mission)[airlock]!
    if (!isLocking) return this.resumeThrough(link)
    this.turnBack((guard) => isBoundFor(guard, link))
    this.replan(link)
  }

  // Whether a specialist sees a guard at this very moment, which neither a memory nor a hacked camera does.
  isWitnessed(guard: Guard): boolean {
    if (inAirlock(guard)) return false
    return this.specialists.some(
      (who) => who.condition === 'up' && !inAirlock(who) && this.isInSight(eyeOf(who), guard, Number.POSITIVE_INFINITY),
    )
  }

  private replan(airlock: Link): void {
    for (const who of this.specialists) {
      if (who.condition !== 'up' || !isBoundFor(who, airlock)) continue
      const goal = who.legs.at(-1)!.to
      halt(who)
      // A walk with no way left fails; an ability looks for its own way again.
      if (!this.send(who, goal) && !who.order) this.endStep(who.kind, false)
    }
  }

  // Guards who had stopped at an airlock go on their way once it is unlocked. Those on alert look again by themselves.
  private resumeThrough({ from, to }: Link): void {
    for (const guard of this.guards) {
      if (guard.machine || guard.condition !== 'up' || guard.state === 'alert' || guard.ride?.aboard) continue
      const stand = guard.legs.at(-1)?.to ?? guard
      if (!near(stand, from, 0.1) && !near(stand, to, 0.1)) continue
      approach(this.mission, guard, groundNear(this.mission, guard.state === 'calm' ? guard.patrol[guard.stop]! : guard.focus))
    }
  }

  private specialist(kind: SpecialistKind): Specialist | undefined {
    return this.specialists.find((who) => who.kind === kind)
  }

  private ready(kind: SpecialistKind): Specialist | undefined {
    const who = this.specialist(kind)
    return this.outcome === 'playing' && who?.condition === 'up' ? who : undefined
  }

  private begin(kind: SpecialistKind, command: Command): boolean {
    const who = this.ready(kind)
    if (!who) return false
    switch (command.do) {
      case 'walk':
        return this.walkTo(kind, command.to, command.running) !== null
      case 'crawl':
        return this.toggleCrawl(kind)
      case 'drop':
        this.putDown(who)
        return true
      case 'wait':
        if (!isLedBy(this, kind)) return false
        release(this, kind)
        return true
      default:
        if (!isPossible(this, who, command)) return false
        lieBack(who)
        Object.assign(who, { order: command, worked: 0, repath: 0, running: false, waiting: false })
        halt(who)
        return true
    }
  }

  private actionsUntil(kind: SpecialistKind, last: number | null): Command['do'][] {
    return aheadUntil(this.plan, kind, last).map(({ command }) => command.do)
  }

  private readyStep(kind: SpecialistKind, id: number): Step | undefined {
    return stepsOf(this.plan, kind).find((step) => step.id === id && step.state === 'ready')
  }

  private isSensible(plan: Plan, id: number): boolean {
    const step = stepsOf(plan).find((each) => each.id === id)
    const who = step && this.ready(step.kind)
    if (!who) return false
    const ahead = stepsOf(plan, step.kind).filter(isAhead)
    const before = ahead.slice(0, ahead.indexOf(step)).map(({ command }) => command.do)
    const { command } = step
    if (!canFollow(who, this.mission.era, before, command.do, isLedBy(this, who.kind))) return false
    if (command.do === 'walk') return this.canPlanWalkTo(who.kind, command.to)
    return !('target' in command) || isProspect(this, command)
  }

  // What takes a body needs a guard in the right state, or a step of anyone that may bring them to it.
  private mayFindBody(command: Command): boolean {
    if (!('target' in command) || !('guard' in command.target)) return true
    const { guard: id } = command.target
    const guard = this.guards.find((each) => each.id === id)
    const isPlanned = (may: (command: Command, guard: number) => boolean) =>
      stepsOf(this.plan).some((step) => isAhead(step) && may(step.command, id))
    switch (command.do) {
      case 'carry':
      case 'tie':
      case 'bind':
      case 'haul':
      case 'uniform':
        return (!!guard && guard.condition !== 'up') || isPlanned(mayFell)
      case 'gag':
        return !!guard?.tied || isPlanned(mayTie)
      case 'loot':
        return !!guard?.tied || guard?.condition === 'dead' || isPlanned(mayYield)
      default:
        return true
    }
  }

  private stepPlan(): void {
    if (!this.plan.running) return
    for (const step of stepsOf(this.plan).filter(isAhead)) {
      const who = this.specialist(step.kind)!
      if (who.condition !== 'up') return this.failPlan(step.id)
      if (step.state === 'underway' && this.isReached(who, step.command)) this.plan = withState(this.plan, step.id, 'done')
    }
    for (const { id, kind, command } of startable(this.plan)) {
      if (!this.isThere(kind, command) && !this.begin(kind, command)) return this.failPlan(id)
      this.plan = withState(this.plan, id, 'underway')
    }
    if (!stepsOf(this.plan).some(isAhead)) this.plan = { ...this.plan, running: false }
  }

  private isThere(kind: SpecialistKind, command: Command): boolean {
    const who = this.specialist(kind)!
    if (command.do !== 'walk' || who.climbed) return false
    const goal = nearestFree(this.mission, command.to, waysOf(who))
    if (!goal || !near(who, goal, 0.1)) return false
    halt(who)
    who.order = null
    return true
  }

  // An ability tells its own end, except talking, which lasts: the spy is there as soon as the guard listens.
  private isReached({ legs, order, worked }: Specialist, command: Command): boolean {
    if (command.do === 'walk') return !legs.length
    if (command.do === 'talk') return order?.do === 'talk' && worked > 0
    return command.do === 'crawl' || command.do === 'drop' || command.do === 'wait'
  }

  private endStep(kind: SpecialistKind, done: boolean): void {
    const step = stepsOf(this.plan, kind).find(({ state }) => state === 'underway')
    if (!step) return
    if (done) this.plan = withState(this.plan, step.id, 'done')
    else this.failPlan(step.id)
  }

  private failPlan(id: number): void {
    this.plan = stopped(this.plan, id)
  }

  private putDown(who: Specialist): void {
    const body = this.guards.find(({ id }) => id === who.carrying)
    who.carrying = null
    if (!body) return
    // Nothing is left inside an airlock.
    const at = inAirlock(who) ? who.legs[0]!.to : who
    Object.assign(body, { carried: false, found: false, ...spotOf(at), z: who.z })
  }

  private stepSpecialist(who: Specialist, seconds: number): void {
    if (who.condition === 'dead') return
    if (who.condition === 'down') {
      const helped = this.specialists.some(
        ({ order, worked }) => worked > 0 && order?.do === 'revive' && 'teammate' in order.target && order.target.teammate === who.kind,
      )
      if (!helped) who.downLeft -= seconds
      if (who.downLeft <= 0) who.condition = 'dead'
    }
    who.armedFor = Math.max(0, who.armedFor - seconds)
    who.exposure = Math.max(0, who.exposure - seconds / FORGET_SECONDS)
    const ending = who.order && !inAirlock(who) ? pursue(this, who, who.order, seconds) : null
    if (ending) this.endStep(who.kind, ending === 'done')
    // Whoever blends in walks at the pace of the crowd, so as not to leave it.
    const pace = isBlended(this.mission, who, this.time) ? CROWD.speed : paceOf(who)
    const heading = advance(who, pace, seconds, (link) => this.isBusy(link))
    if (heading !== null) who.facing = heading
    this.swim(who, seconds)
    this.breathe(who, seconds)
    if (!who.legs.length) who.running = false
    const body = this.guards.find(({ id }) => id === who.carrying)
    if (body) Object.assign(body, { level: who.level, x: who.x, y: who.y, z: who.z })
  }

  private swim(who: Specialist, seconds: number): void {
    who.wet = who.kind === 'diver' && who.condition === 'up' && !who.climbed && isInWater(this.mission, who)
    if (!isUnderWater(who)) {
      who.air = Math.min(AIR.seconds, who.air + AIR.back * seconds)
      return
    }
    who.air = Math.max(0, who.air - seconds)
    if (who.air === 0) who.crawling = false
  }

  private breathe(who: Specialist, seconds: number): void {
    if (who.waiting || inAirlock(who) || !isInVacuum(this.mission, who)) return
    const rate = (who.running && who.moving ? VACUUM.running : 1) * (who.kind === 'diver' ? VACUUM.diver : 1)
    who.supply = Math.max(0, who.supply - rate * seconds)
    if (!who.supply && who.condition === 'up') this.hurt(who, VACUUM.harm * seconds, false)
  }

  private stepDevices(seconds: number): void {
    this.traps = this.traps.filter((trap) => {
      const guard = this.guards.find(
        (each) =>
          each.condition === 'up' && !each.climbed && !each.machine && !isDog(each) && !each.ride?.aboard && near(each, trap, TRAP_REACH),
      )
      if (guard) this.fell(guard, 'dead')
      return !guard
    })
    for (const grenade of this.grenades) {
      grenade.left -= seconds
      if (grenade.left <= 0) this.explode(grenade.to, GRENADE, true)
    }
    this.grenades = this.grenades.filter(({ left }) => left > 0)
    // Before the charges, so that whoever one of them dooms gets all of their time.
    this.stepDoomed(seconds)
    for (const charge of this.charges) {
      if (charge.held || charge.timed) continue
      charge.left -= seconds
      if (charge.left > 0) continue
      if (charge.panel !== undefined) {
        this.breach(charge.panel)
        continue
      }
      this.done[charge.objective!] = true
      this.mission = withBlown(this.mission, charge.objective!)
      this.explode(charge, CHARGE, false)
      // Whoever the meeting loses is no news to a camp which has just heard it blow.
      if (isTimed(this.mission.events, charge.objective!)) this.report(charge)
    }
    this.charges = this.charges.filter(({ left }) => left > 0)
  }

  private report(at: Spot): void {
    for (const guard of this.guards)
      if (guard.condition === 'dead' && guard.level === at.level && distance(at, guard) <= CHARGE.radius) guard.found = true
  }

  // Whether a convoy stands within reach of the blast of one of the charges waiting for the order.
  get isConvoyAtCharges(): boolean {
    return this.charges.some(
      (charge) =>
        charge.held &&
        this.vehicles.some(
          (vehicle) =>
            vehicle.convoy &&
            !vehicle.away &&
            vehicle.level === charge.level &&
            distance(closestOnVehicle(vehicle, charge), charge) <= CHARGE.radius,
        ),
    )
  }

  // Fires the charges that wait for the order. Without a convoy to take with them, they are wasted and the mission is lost.
  detonate(): void {
    if (!this.isConvoyAtCharges) this.outcome = 'lost'
    for (const charge of this.charges) {
      if (!charge.held) continue
      charge.held = false
      charge.left = 0
    }
  }

  private stepDoomed(seconds: number): void {
    for (const doomed of this.doomed) {
      doomed.left -= seconds
      if (doomed.left > 0) continue
      const guard = this.guards.find(({ id }) => id === doomed.guard)
      if (guard && guard.condition !== 'dead') this.fell(guard, 'dead')
    }
    this.doomed = this.doomed.filter(({ left }) => left > 0)
  }

  // Blows a panel open: its compartment, if it still has air, loses it for good.
  private breach(panel: number): void {
    const { inside, compartment } = this.mission.panels[panel]!
    // Heard while there is still air to carry it.
    this.explode(inside, CHARGE, false)
    const isLost = (spot: Spot) => compartmentAt(this.mission, spot) === compartment
    const hadAir = isLost(inside)
    const isAlarmed = hadAir && this.mission.alarms.some((at, i) => isLost(at) && !this.deadAlarms.some(({ alarm }) => alarm === i))
    const exposed = this.guards.filter(
      // Whoever is in an airlock counts for the side they are heading to.
      (guard) => !guard.machine && !guard.suit && guard.condition !== 'dead' && isLost(inAirlock(guard) ? guard.legs[0]!.to : guard),
    )
    if (hadAir) this.doomed.push(...exposed.map(({ id }) => ({ guard: id, left: VACUUM.venting })))
    this.breaches.push(panel)
    this.mission = withBreach(this.mission, panel)
    // A way planned while there was air may now lead someone without a suit out.
    this.turnBack((guard) => !guard.suit)
    if (isAlarmed) this.ringAlarm({ focus: inside })
  }

  // Looks again for the way of the guards whose own no longer holds.
  private turnBack(isAffected: (guard: Guard) => boolean): void {
    for (const guard of this.guards) {
      if (guard.machine || !guard.legs.length || !isAffected(guard)) continue
      const goal = guard.legs.at(-1)!.to
      halt(guard)
      if (sendTo(this.mission, guard, goal, { suit: guard.suit })) continue
      // Or they would ring from the airlock an alarm they can no longer reach.
      guard.errand = null
      approach(this.mission, guard, goal)
    }
  }

  private explode(at: Spot, { radius, damage }: { radius: number; damage: number }, sheltered: boolean): void {
    const centre = { ...spotOf(at), z: heightOf(at.level) }
    const isHit = (body: Body, low: boolean) =>
      !inAirlock(body) &&
      Math.hypot(distance(body, at), body.z - centre.z) <= radius &&
      (!sheltered || canSee(this.mission, { ...centre, z: centre.z + CHEST.crawling }, chestOf(body, low)))
    this.blasts.push({ ...centre, radius, age: 0 })
    for (const guard of this.guards) if (guard.condition !== 'dead' && isHit(guard, false)) hurtGuard(this, guard, damage, null)
    for (const who of this.specialists) if (who.condition === 'up' && isHit(who, isLow(who))) this.hurt(who, damage)
    for (const ward of this.wards) if (ward.condition === 'up' && !ward.safe && isHit(ward, ward.crawling)) this.hurtWard(ward, damage)
    this.makeNoise(centre, NOISE.blast)
  }

  private stepNoise(seconds: number): void {
    this.footstep -= seconds
    if (this.footstep > 0) return
    this.footstep = FOOTSTEP_SECONDS
    for (const who of this.specialists) {
      if (who.running && who.moving && !who.wet && !inAirlock(who)) this.makeNoise(who, NOISE.run)
      hearSteps(this, who)
    }
    for (const ward of this.wards) {
      if (!isExposed(this, ward)) continue
      if (ward.running && ward.moving) this.makeNoise(ward, NOISE.run)
      hearSteps(this, ward)
    }
  }

  private hasLeft(guard: Guard): boolean {
    const { reinforcement, condition, state, legs, patrol } = guard
    return reinforcement && condition === 'up' && state === 'calm' && !legs.length && near(guard, patrol[0]!, 0.5)
  }

  // The team shares what each of its members sees, all around them.
  private look(): void {
    const eyes = this.specialists
      .filter((who) => who.condition === 'up' && !inAirlock(who))
      .map((who) => ({ ...eyeOf(who), range: sightOf(who) }))
    const cameras = this.guards.filter(({ hacked, condition, blind }) => hacked && condition === 'up' && blind <= 0)
    for (const guard of this.guards) {
      const known = this.sightings.get(guard.id)
      if (inAirlock(guard)) {
        if (known) known.visible = false
        continue
      }
      const seen =
        guard.carried ||
        this.isAtFusedCharge(guard) ||
        eyes.some((eye) => this.isInSight(eye, guard, known ? Number.POSITIVE_INFINITY : eye.range)) ||
        cameras.some((camera) => camera !== guard && zoneOf(this.mission, camera, guard, guard.condition !== 'up') !== null)
      if (!seen && !known) continue
      const since = seen ? this.time : known!.since
      const lost = this.time - since - FOLLOW_SECONDS
      const visible = seen || (known!.visible && lost < 0)
      if (visible) this.sightings.set(guard.id, { ...spotOf(guard), z: guard.z, facing: guard.facing, visible, since })
      else known!.visible = false
      // A body or a camera stays where it was seen, a guard does not.
      if (guard.condition === 'up' && guard.kind !== 'camera' && lost >= MEMORY_SECONDS) this.sightings.delete(guard.id)
    }
    for (const id of this.sightings.keys()) if (!this.guards.some((guard) => guard.id === id)) this.sightings.delete(id)
  }

  // Once the radio has told they are in, the player sees them, walls or not.
  private isAtFusedCharge(guard: Guard): boolean {
    return this.charges.some(
      (charge) =>
        charge.objective !== undefined &&
        !charge.timed &&
        isTimed(this.mission.events, charge.objective) &&
        charge.level === guard.level &&
        distance(charge, guard) <= CHARGE.radius * 2,
    )
  }

  // A head or a shoulder that sticks out is enough.
  private isInSight(eye: Eye, guard: Guard, range: number): boolean {
    const chest = chestOf(guard, guard.condition !== 'up')
    if (canSee(this.mission, eye, chest, range)) return true
    const gap = distance(eye, guard)
    if (guard.condition !== 'up' || gap > range || gap === 0) return false
    const [aside, along] = [((guard.y - eye.y) / gap) * SHOULDER, ((guard.x - eye.x) / gap) * SHOULDER]
    return [
      { ...chest, z: guard.z + HEAD },
      { ...chest, x: chest.x - aside, y: chest.y + along },
      { ...chest, x: chest.x + aside, y: chest.y - along },
    ].some((part) => canSee(this.mission, eye, part))
  }

  private settle(): void {
    if (!this.specialists.length || this.outcome !== 'playing') return
    if (this.specialists.some(({ condition }) => condition === 'dead') || this.specialists.every(({ condition }) => condition !== 'up')) {
      this.outcome = 'lost'
      return
    }
    settleWards(this)
    if (isEscortLost(this)) {
      this.outcome = 'lost'
      return
    }
    this.mission.objectives.forEach((objective, i) => {
      if (
        objective.kind === 'reach' &&
        this.specialists.some((who) => who.level === objective.level && insidePolygon(pointsOf(objective.shape), who))
      ) {
        // biome-ignore format: a condition
        this.done[i] = true
      }
    })
    const isLeft = this.mission.objectives.some(
      ({ optional, kind }, i) => !optional && kind !== 'quiet' && !this.done[i] && this.isShown(i),
    )
    if (isLeft || isWinPending(this.mission, this.events)) return
    const { level, points } = this.mission.extraction
    const inside = (who: Specialist) => who.condition === 'up' && who.level === level && !who.climbed && insidePolygon(points, who)
    if (!this.sealed && this.specialists.every(inside)) this.outcome = 'won'
  }
}
