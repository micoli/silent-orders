import { distance, insidePolygon } from '../geometry/polygon'
import type { Mission } from '../mission/compile'
import type { SpecialistKind, Spot } from '../mission/schema'
import { nearestFree } from '../space/path'
import { canSee } from '../space/sight'
import { advance, type Body, halt, near, sendTo, spotOf } from './body'
import { type Guard, guardsOf, newGuard } from './guard'
import { hear, startSearch, stepGuard } from './guardMind'
import {
  ALARM_SECONDS,
  ARM_REACH,
  CARRY_SPEED,
  CRAWL_SPEED,
  DOWN_SECONDS,
  NOISE,
  REVIVE,
  RUN_SPEED,
  STUN_SECONDS,
  TEAM_SIGHT,
  WALK_SPEED,
} from './rules'
import { type Ability, abilitiesOf, chestOf, eyeOf, newSpecialist, type Order, type Specialist } from './specialist'

export type Outcome = 'playing' | 'won' | 'lost'

type High = Spot & { z: number }

export interface Shot {
  from: High
  to: High
  age: number
}

export interface Noise extends High {
  radius: number
  age: number
}

// What the team knows of a guard: where they are, or where they were last seen.
export interface Sighting extends High {
  facing: number
  visible: boolean
}

const SHOT_SECONDS = 0.15
const NOISE_SECONDS = 0.6
const FOOTSTEP_SECONDS = 0.3
const PURSUIT_SECONDS = 0.25

// The authoritative state of a mission and its rules.
export class World {
  readonly specialists: Specialist[]
  guards: Guard[]
  shots: Shot[] = []
  noises: Noise[] = []
  readonly sightings = new Map<number, Sighting>()
  time = 0
  alerts = 0
  alarms = 0
  // Seconds during which the last alarm still rings.
  alarmLeft = 0
  outcome: Outcome = 'playing'
  private nextGuard: number
  private footstep = 0

  constructor(
    readonly mission: Mission,
    private seed = 1,
  ) {
    this.specialists = mission.team.map(({ specialist, start }) => newSpecialist(specialist, start))
    this.guards = guardsOf(mission.guards)
    this.nextGuard = this.guards.length
    this.look()
  }

  // Drawn from a seed kept with the state, so that a round can be replayed.
  random(): number {
    this.seed = (this.seed + 0x6d2b79f5) | 0
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  // The extraction stays closed while a guard is after someone.
  get sealed(): boolean {
    return this.guards.some(({ condition, state }) => condition === 'up' && (state === 'alert' || state === 'search'))
  }

  // Sends a specialist as close as possible to a spot and returns where they will stop, or null when nowhere can be reached.
  walkTo(kind: SpecialistKind, spot: Spot, running = false): Spot | null {
    const who = this.ready(kind)
    const goal = nearestFree(this.mission, spot)
    if (!who || !goal || !sendTo(this.mission, who, goal)) return null
    who.order = null
    who.running = running && who.carrying === null
    if (who.running) who.crawling = false
    return goal
  }

  toggleCrawl(kind: SpecialistKind): void {
    const who = this.ready(kind)
    if (!who || who.carrying !== null) return
    who.crawling = !who.crawling
    who.running = false
  }

  guardsFor(kind: SpecialistKind, ability: Ability): Guard[] {
    const who = this.ready(kind)
    if (!who || ability === 'revive' || !abilitiesOf(kind).includes(ability) || who.carrying !== null) return []
    return this.guards.filter(({ id, condition, state, carried }) => {
      if (!this.sightings.get(id)?.visible) return false
      if (ability === 'carry') return condition !== 'up' && !carried
      return condition === 'up' && state !== 'alert'
    })
  }

  teammatesFor(kind: SpecialistKind, ability: Ability): Specialist[] {
    if (ability !== 'revive' || !this.ready(kind)) return []
    return this.specialists.filter((mate) => mate.kind !== kind && mate.condition === 'down')
  }

  useOnGuard(kind: SpecialistKind, ability: 'knife' | 'stun' | 'carry', guard: number): boolean {
    if (!this.guardsFor(kind, ability).some(({ id }) => id === guard)) return false
    return this.begin(kind, { ability, guard, repath: 0 })
  }

  revive(kind: SpecialistKind, teammate: SpecialistKind): boolean {
    if (!this.teammatesFor(kind, 'revive').some((mate) => mate.kind === teammate)) return false
    return this.begin(kind, { ability: 'revive', teammate, repath: 0 })
  }

  drop(kind: SpecialistKind): void {
    const who = this.specialist(kind)
    if (who) this.putDown(who)
  }

  step(seconds: number): void {
    if (this.outcome !== 'playing') return
    this.time += seconds
    this.alarmLeft = Math.max(0, this.alarmLeft - seconds)
    this.shots = this.shots.filter((shot) => (shot.age += seconds) < SHOT_SECONDS)
    this.noises = this.noises.filter((noise) => (noise.age += seconds) < NOISE_SECONDS)
    for (const who of this.specialists) this.stepSpecialist(who, seconds)
    this.stepNoise(seconds)
    for (const guard of [...this.guards]) stepGuard(this, guard, seconds)
    this.guards = this.guards.filter((guard) => !this.hasLeft(guard))
    this.look()
    this.settle()
  }

  hurt(target: Specialist, damage: number): void {
    target.health = Math.max(0, target.health - damage)
    target.worked = 0
    if (target.health > 0 || target.condition !== 'up') return
    this.putDown(target)
    Object.assign(target, { condition: 'down', downLeft: DOWN_SECONDS, order: null, running: false, crawling: false })
    halt(target)
  }

  fell(guard: Guard, condition: 'stunned' | 'dead'): void {
    halt(guard)
    Object.assign(guard, { condition, wakesIn: STUN_SECONDS, detection: 0, errand: null, state: 'calm', found: false, moving: false })
  }

  wake(guard: Guard): void {
    const carrier = this.specialists.find(({ carrying }) => carrying === guard.id)
    if (carrier) this.putDown(carrier)
    guard.condition = 'up'
    startSearch(this, guard, guard)
  }

  // Heard through walls, by whoever is close enough in three dimensions.
  makeNoise(source: Body, radius: number): void {
    this.noises.push({ ...spotOf(source), z: source.z, radius, age: 0 })
    for (const guard of this.guards) {
      if (guard === source || Math.hypot(distance(guard, source), guard.z - source.z) > radius) continue
      hear(this, guard, source)
    }
  }

  ringAlarm(guard: Guard): void {
    this.alarms++
    this.alarmLeft = ALARM_SECONDS
    const { reinforcements } = this.mission
    if (!reinforcements || this.guards.some(({ reinforcement }) => reinforcement)) return
    for (let i = 0; i < reinforcements.count; i++) {
      const called = newGuard(this.nextGuard++, 'patroller', [{ ...reinforcements.entry, wait: 0 }])
      called.reinforcement = true
      this.guards.push(called)
      startSearch(this, called, guard.focus)
    }
  }

  private specialist(kind: SpecialistKind): Specialist | undefined {
    return this.specialists.find((who) => who.kind === kind)
  }

  private ready(kind: SpecialistKind): Specialist | undefined {
    const who = this.specialist(kind)
    return this.outcome === 'playing' && who?.condition === 'up' ? who : undefined
  }

  private begin(kind: SpecialistKind, order: Order): boolean {
    const who = this.ready(kind)
    if (!who) return false
    who.order = order
    who.worked = 0
    who.running = false
    return true
  }

  private putDown(who: Specialist): void {
    const body = this.guards.find(({ id }) => id === who.carrying)
    who.carrying = null
    if (!body) return
    Object.assign(body, { carried: false, found: false, ...spotOf(who), z: who.z })
  }

  private stepSpecialist(who: Specialist, seconds: number): void {
    if (who.condition === 'dead') return
    if (who.condition === 'down') {
      const helped = this.specialists.some(({ order, worked }) => worked > 0 && order?.ability === 'revive' && order.teammate === who.kind)
      if (!helped) who.downLeft -= seconds
      if (who.downLeft <= 0) who.condition = 'dead'
    }
    if (who.order) this.pursue(who, who.order, seconds)
    const pace = who.running ? RUN_SPEED : who.crawling ? CRAWL_SPEED : WALK_SPEED
    const heading = advance(who, who.carrying === null ? pace : CARRY_SPEED, seconds)
    if (heading !== null) who.facing = heading
    if (!who.legs.length) who.running = false
    const body = this.guards.find(({ id }) => id === who.carrying)
    if (body) Object.assign(body, { level: who.level, x: who.x, y: who.y, z: who.z })
  }

  private pursue(who: Specialist, order: Order, seconds: number): void {
    const target =
      order.ability === 'revive'
        ? this.teammatesFor(who.kind, 'revive').find(({ kind }) => kind === order.teammate)
        : this.guards.find(({ id, condition, state, carried }) => {
            if (id !== order.guard) return false
            return order.ability === 'carry' ? condition !== 'up' && !carried : condition === 'up' && state !== 'alert'
          })
    if (!target) return this.giveUp(who)
    if (near(who, target, ARM_REACH) && !who.climbed) {
      halt(who)
      return this.handle(who, order, target, seconds)
    }
    who.worked = 0
    order.repath -= seconds
    if (order.repath > 0) return
    order.repath = PURSUIT_SECONDS
    if (!sendTo(this.mission, who, nearestFree(this.mission, target) ?? target)) this.giveUp(who)
  }

  private handle(who: Specialist, order: Order, target: Body, seconds: number): void {
    if (order.ability === 'revive') {
      who.worked += seconds
      if (who.worked < REVIVE.seconds) return
      Object.assign(target, { condition: 'up', health: REVIVE.health, downLeft: 0 })
      return this.giveUp(who)
    }
    const guard = target as Guard
    this.giveUp(who)
    if (order.ability !== 'carry') return this.fell(guard, order.ability === 'knife' ? 'dead' : 'stunned')
    guard.carried = true
    who.carrying = guard.id
    who.crawling = false
  }

  private giveUp(who: Specialist): void {
    who.order = null
    who.worked = 0
    halt(who)
  }

  private stepNoise(seconds: number): void {
    this.footstep -= seconds
    if (this.footstep > 0) return
    this.footstep = FOOTSTEP_SECONDS
    for (const who of this.specialists) if (who.running && who.moving) this.makeNoise(who, NOISE.run)
  }

  private hasLeft({ reinforcement, condition, state, legs, patrol, ...at }: Guard): boolean {
    return reinforcement && condition === 'up' && state === 'calm' && !legs.length && near(at, patrol[0]!, 0.5)
  }

  // The team shares what each of its members sees, all around them.
  private look(): void {
    const eyes = this.specialists.filter(({ condition }) => condition === 'up').map(eyeOf)
    for (const guard of this.guards) {
      const chest = chestOf(guard, guard.condition !== 'up')
      const visible = guard.carried || eyes.some((eye) => canSee(this.mission, eye, chest, TEAM_SIGHT))
      const known = this.sightings.get(guard.id)
      if (visible) this.sightings.set(guard.id, { ...spotOf(guard), z: guard.z, facing: guard.facing, visible })
      else if (known) known.visible = false
    }
    for (const id of this.sightings.keys()) if (!this.guards.some((guard) => guard.id === id)) this.sightings.delete(id)
  }

  private settle(): void {
    if (!this.specialists.length) return
    if (this.specialists.some(({ condition }) => condition === 'dead') || this.specialists.every(({ condition }) => condition !== 'up')) {
      this.outcome = 'lost'
      return
    }
    const { level, points } = this.mission.extraction
    const inside = (who: Specialist) => who.condition === 'up' && who.level === level && !who.climbed && insidePolygon(points, who)
    if (!this.sealed && this.specialists.every(inside)) this.outcome = 'won'
  }
}
