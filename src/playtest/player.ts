import { distance, insidePolygon } from '../shared/geometry/polygon'
import { closestOn, edgesOf } from '../shared/geometry/segment'
import { cutAt, footprintOf, type Mission, withCut, withUnlocked } from '../shared/mission/compile'
import type { SpecialistKind, Spot } from '../shared/mission/schema'
import { isInWater } from '../shared/space/path'
import { canSee } from '../shared/space/sight'
import { advance, heightOf, sendTo } from '../shared/world/body'
import type { Ability, Command, Target } from '../shared/world/commands'
import { ARM_REACH, CHARGE, CHEST, DROWN_REACH, EYES, NOISE, RIFLE, TAKE_REACH, TICK_SECONDS } from '../shared/world/rules'
import { chestAt, isLow, paceOf, type Specialist, waysOf } from '../shared/world/specialist'
import { World } from '../shared/world/world'
import { placeOf, targetOf } from './devices'
import { Forecast, FRAME, type Look } from './forecast'
import { type Phase, planWalk, type Waypoint } from './planner'
import type { Device, Step, Walkthrough } from './walkthrough'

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
}

export interface Failure {
  reason: string
  // The step of the walkthrough they were at, past the last one when leaving.
  step: number
  who: SpecialistKind
  at: Spot
}

const PATIENCE = 30
const LIMIT = 2400
// Leaves room for a click that lands beside its target.
const SLACK = 0.25
export const REST = 45
const BLAST_SPARE = 1.5
// How long they keep a guard in their sights, and what they leave between a shot and who could hear it.
const AIMING = { seconds: 2.5, spare: 1 }

const lookOf = (who: Specialist): Look => ({ crawling: isLow(who), uniform: who.carrying === null ? who.uniform : null })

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
  private readonly shelters = [REST, REST / 4].map((seconds) => this.resting(undefined, seconds))

  constructor(
    private readonly mission: Mission,
    readonly world: World,
    private readonly hand: Hand,
    seed: number,
  ) {
    this.random = seededRandom(seed)
    this.busy = world.specialists[0]!.kind
    this.forecast = new Forecast(mission, world, hand.caution)
  }

  play(steps: Walkthrough): void {
    steps.forEach((step, i) => {
      this.step = i
      this.busy = step.who
      this.follow(step)
    })
    this.step = steps.length
    const { level, points } = this.mission.extraction
    const towards = { level, x: (points[0]!.x + points[2]!.x) / 2, y: (points[0]!.y + points[2]!.y) / 2 }
    const arrived = (who: Specialist) => who.level === level && insidePolygon(points, who)
    const leave: Phase = {
      towards,
      finish: (spot, from, to) =>
        spot.level === level && to >= from + REST && [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([dx, dy]) => insidePolygon(points, { x: spot.x + dx!, y: spot.y + dy! })) ? from : null, // biome-ignore format: a condition
    }
    while (this.world.outcome === 'playing') {
      const next = this.world.specialists.find((who) => !arrived(who))
      if (next) this.walk(next.kind, [leave], () => arrived(next))
      else this.pass(1)
      const down = this.world.specialists.find(({ condition }) => condition !== 'up')
      if (down) throw new GivenUp('is down', down.kind)
      if (this.world.time > LIMIT) throw new GivenUp('the extraction stays closed')
    }
  }

  private follow(step: Step): void {
    const { who } = step
    if ('go' in step) {
      const [x, y, level = 0] = step.go
      const goal = { level, x, y }
      return this.walk(who, [this.standing(goal)], () => this.isNear(who, goal, 0.8))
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
      const objective = this.mission.objectives[step.take]!
      if (objective.kind !== 'take') throw new GivenUp('nothing to take')
      const { at } = objective
      const phase = this.acting(1.2, at, (spot) => spot.level === at.level && distance(spot, at) <= TAKE_REACH - SLACK && canSee(this.world.mission, chestAt(spot), chestAt(at))) // biome-ignore format: a call
      return this.act(who, 'take', { objective: step.take }, [phase, this.resting()], () => this.world.done[step.take]!)
    }
    if ('charge' in step) {
      const objective = this.mission.objectives[step.charge]!
      if (objective.kind !== 'destroy') throw new GivenUp('nothing to destroy')
      const { target } = objective
      const sides = edgesOf(footprintOf(target))
      const isClose = (spot: Spot) =>
        spot.level === target.level && sides.some((side) => distance(closestOn(side, spot), spot) <= ARM_REACH - SLACK)
      const away = this.resting((spot) => spot.level !== target.level || distance(spot, target) > CHARGE.radius + BLAST_SPARE)
      const isSet = () => this.world.done[step.charge]! || this.world.charges.some(({ objective }) => objective === step.charge)
      this.act(who, 'charge', { objective: step.charge }, [this.acting(4, target, isClose), away], isSet)
      return this.walk(who, [away], () => this.world.done[step.charge]!)
    }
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
    if ('snipe' in step) return this.act(who, 'snipe', { guard: step.snipe }, [this.sniping(step.snipe)], () => this.isDown(step.snipe))
    if ('drown' in step) return this.drown(who, step.drown)
    const [ability, id] = 'stun' in step ? (['stun', step.stun] as const) : (['knife', step.knife] as const)
    const behind: Phase = {
      towards: undefined,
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
  private sniping(id: number): Phase {
    const steps = Math.ceil(AIMING.seconds / FRAME)
    const isHeard = (spot: Spot, time: number) =>
      this.world.guards.some(({ id: other, machine }) => {
        const guard = other === id || machine ? undefined : this.forecast.guardAt(other, time)
        if (guard?.condition !== 'up') return false
        return Math.hypot(distance(guard, spot), guard.z - heightOf(spot.level)) <= NOISE.rifle + AIMING.spare
      })
    const isSeen = (spot: Spot, time: number) => {
      const guard = this.forecast.guardAt(id, time)
      if (!guard || distance(guard, spot) > RIFLE.reach - SLACK) return false
      const eye = { ...spot, z: heightOf(spot.level) + EYES.standing }
      return canSee(this.world.mission, eye, { x: guard.x, y: guard.y, z: guard.z + CHEST.standing })
    }
    return {
      finish: (spot, from, to) => {
        let seen = 0
        for (let time = from; time <= Math.min(to, from + 60); time += FRAME) {
          seen = isSeen(spot, time) ? seen + 1 : 0
          if (seen > steps && !isHeard(spot, time)) return time - steps * FRAME
        }
        return null
      },
    }
  }

  private drown(who: SpecialistKind, id: number): void {
    const pulling: Phase = {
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
    return { towards, finish: (spot, from, to) => (isThere(spot) && from + seconds <= to ? from + seconds : null) }
  }

  private standing(goal: Spot): Phase {
    return this.acting(REST, goal, (spot) => spot.level === goal.level && distance(spot, goal) <= 0.5)
  }

  // Anywhere out of sight for a good while.
  private resting(isFine: (spot: Spot) => boolean = () => true, seconds = REST): Phase {
    return { finish: (spot, from, to) => (isFine(spot) && from + seconds <= to ? from : null) }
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
      while (isBusy() && this.world.outcome === 'playing') this.pass(TICK_SECONDS * 2)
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
        if (lost > PATIENCE) throw new GivenUp('sees no way', kind)
        this.mind(kind)
        if (!this.retreat(kind, 4)) this.pass(1)
        continue
      }
      lost = 0
      const first = way.filter(({ phase }) => phase === 0)
      const isThere = first.every(({ spot }) => spot.level === who.level && distance(spot, who) < 0.6)
      if (isThere && !isOver) {
        const start = way[first.length]!.time
        // For a moving guard, the moment counts too.
        if (phases[0]!.towards || start - now < 0.6) return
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
    const walker = { ...who, carrying: who.carrying !== null, uniform: who.carrying === null ? who.uniform : null }
    return planWalk(this.world.mission, this.forecast, { ...walker, ways: waysOf(who) }, time, phases, ahead)
  }

  // The next click along a way: as far as one order goes without being noticed. Returns whether there was something to do or to wait for.
  private advance(who: Specialist, way: Waypoint[], now: number, delay: number, phases: Phase[]): boolean {
    const latest = this.hand.reaction[1]
    const goesOn = (spot: Spot, crawling: boolean, time: number) =>
      this.planFor({ ...who, ...spot, crawling }, time + 2 * latest, phases, true) !== null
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
      if (!goesOn(to, who.crawling, arrival)) {
        risky ??= to
        continue
      }
      return this.send(who.kind, to, delay)
    }
    // Better to go back than to be caught here, and better to go on than to stay.
    if (risky && !this.isCalm(who, who.crawling, 5)) return this.retreat(who.kind, 5) || this.send(who.kind, risky, delay)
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
    return this.forecast
      .safeAt(who, { ...lookOf(who), crawling: crawling || who.wet })
      .some(({ from, to }) => time >= from && time + seconds <= to)
  }

  // When an order given now gets there, null when someone would notice on the way or before the moment planned there.
  private stroll(who: Specialist, goal: Spot, now: number, until: number): number | null {
    const body = structuredClone(who)
    if (!sendTo(this.world.mission, body, goal, waysOf(who))) return null
    const { swims } = waysOf(who)
    const look = lookOf(who)
    // Late already: they leave with no margin, unless a guard sees them anyway.
    const late = !this.forecast.isSafe(who, look, now)
    const seen = late && !this.forecast.isSafe(who, look, now, true)
    let arrival = now
    for (let time = now + FRAME; body.legs.length || time < Math.max(until, arrival + this.hand.reaction[1]); time += FRAME) {
      if (body.legs.length) arrival = time
      advance(body, paceOf({ ...body, running: false }), FRAME)
      if (swims) body.wet = isInWater(this.world.mission, body)
      const isLeaving = late && time < now + 1.5
      if (!(seen && isLeaving) && !this.forecast.isSafe(body, lookOf(body), time, isLeaving)) return null
      if (time > now + 90) return null
    }
    return Math.max(arrival, until)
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
    if (this.isCalm(who, who.crawling, notice)) return false
    if (!isLow(who) && who.carrying === null && this.isCalm(who, true, REST)) return this.click(kind, { do: 'crawl' })
    const way = this.shelters.reduce<Waypoint[] | null>((found, shelter) => found ?? this.planFor(who, time + 0.4, [shelter]), null) // biome-ignore format: a search
    if (!way) return false
    const change = way.findIndex(({ crawling }) => crawling !== who.crawling)
    if (change === 1) return this.click(kind, { do: 'crawl' })
    const walked = change < 0 ? way : way.slice(0, change)
    const reached = walked.slice(1).flatMap(({ spot, time: until }) => {
      const arrival = this.stroll(who, spot, time + 0.4, until)
      return arrival === null ? [] : [{ spot, arrival }]
    })
    const goesOn = ({ spot, arrival }: (typeof reached)[number]) =>
      this.planFor({ ...who, ...spot }, arrival + 2 * this.hand.reaction[1], [this.shelters.at(-1)!], true) !== null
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
    }
    const down = this.world.specialists.find(({ condition }) => condition !== 'up')
    if (down) throw new GivenUp('is down', down.kind)
    if (this.world.time > LIMIT) throw new GivenUp('takes too long')
    if (Date.now() > this.deadline) throw new GivenUp('out of time')
  }

  failed(reason: string, kind = this.busy): Failure {
    const { level, x, y } = this.specialist(kind)
    return { reason, step: this.step, who: kind, at: { level, x, y } }
  }
}

const POSTURE_LEAD = 0.8

export const playThrough = (mission: Mission, steps: Walkthrough, hand: Hand, seed = 1): Playthrough => {
  const player = new Player(mission, new World(mission), hand, seed)
  const { world, clicks } = player
  try {
    player.play(steps)
    return { world, clicks, failure: world.outcome === 'won' ? null : player.failed(world.outcome) }
  } catch (error) {
    if (!(error instanceof GivenUp)) throw error
    return { world, clicks, failure: player.failed(error.message, error.who) }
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
  for (let i = 0; i < 60 / TICK_SECONDS && world.outcome === 'playing'; i++) world.step(TICK_SECONDS)
  return world
}
