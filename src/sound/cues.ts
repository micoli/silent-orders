import { distance } from '../shared/geometry/polygon'
import { airlocksOf, isInSpace, isThrough, LEVEL_HEIGHT, type Link } from '../shared/mission/compile'
import type { SpecialistKind } from '../shared/mission/schema'
import { type Body, heightOf, near } from '../shared/world/body'
import { type Guard, type GuardState, isDog } from '../shared/world/guard'
import { ARM_REACH, DROWN_REACH, HOLOGRAM, LOW_AIR, STONE, VACUUM } from '../shared/world/rules'
import type { Specialist } from '../shared/world/specialist'
import { isLeadable } from '../shared/world/ward'
import type { World } from '../shared/world/world'
import type { EffectName, GuardSituation, Situation, WardSituation } from './catalog'
import { isHeard } from './earshot'
import { groundAt } from './ground'
import { RadioWatch } from './radio'

export interface Place {
  x: number
  y: number
  z: number
}

// Whose steps are heard.
export type Gait = 'guard' | 'team'

export type Cue =
  // `direct` for what is heard the same from either side of a hull.
  | { kind: 'sound'; name: EffectName; at: Place | null; direct?: true; gait?: Gait }
  | { kind: 'talk'; guard: number; situation: GuardSituation; at: Place }
  | { kind: 'cry'; guard: number; at: Place }
  | { kind: 'reply'; who: SpecialistKind; situation: Situation }
  | { kind: 'ward'; group: number; situation: WardSituation; at: Place }

// How far one goes between two sounds of steps, in cells.
const STRIDE = { crawl: 0.7, walk: 0.75, run: 1.05, swim: 1.3 }
// Someone who moves further than this at once was moved by a save.
const LEAP = 2
// Ages are rounded on their way to the other players.
const ROUNDING = 0.003
// Time going back, or further than this at once, comes from a save.
const LONGEST_GAP = 2

interface Heard extends Place {
  walked: number
  climbed: number
  condition: Guard['condition'] | Specialist['condition']
}
interface HeardGuard extends Heard {
  state: GuardState
  carried: boolean
  stripped: boolean
  tied: boolean
  gagged: boolean
  looted: boolean
  cryIn: number
}
interface HeardSpecialist extends Heard {
  health: number
  worked: number
  supply: number
}

interface Snapshot {
  time: number
  guards: Map<number, HeardGuard>
  specialists: Map<SpecialistKind, HeardSpecialist>
  escorts: (SpecialistKind | null)[]
  wards: { health: number; safe: boolean }[]
  alerts: number
  traps: number
  charges: Map<string, number>
  grenades: number
  cuts: number
  disabled: number
  airlocks: string
  breaches: number
  done: boolean[]
  outcome: World['outcome']
}

const placeOf = ({ x, y, z }: Place): Place => ({ x, y, z })

const disabledIn = ({ unlocked, deadAlarms, guards }: World) =>
  unlocked.length + deadAlarms.length + guards.filter(({ hacked }) => hacked).length

const chargeKey = ({ objective, panel }: World['charges'][number]) => `${objective}-${panel}`

const snapshotOf = (world: World, before: Snapshot | null): Snapshot => ({
  time: world.time,
  guards: new Map(
    world.guards.map((guard) => {
      const { id, condition, state, carried, stripped, tied, gagged, looted, cryIn, climbed } = guard
      const walked = before?.guards.get(id)?.walked ?? 0
      return [id, { ...placeOf(guard), walked, climbed, condition, state, carried, stripped, tied, gagged, looted, cryIn }]
    }),
  ),
  specialists: new Map(
    world.specialists.map((who) => {
      const { kind, condition, health, worked, climbed, supply } = who
      const walked = before?.specialists.get(kind)?.walked ?? 0
      return [kind, { ...placeOf(who), walked, climbed, condition, health, worked, supply }]
    }),
  ),
  traps: world.traps.length,
  charges: new Map(world.charges.map((charge) => [chargeKey(charge), charge.left])),
  grenades: world.grenades.length,
  cuts: world.cuts.length,
  disabled: disabledIn(world),
  airlocks: world.lockedAirlocks.join(),
  breaches: world.breaches.length,
  done: [...world.done],
  escorts: world.escorts.map(({ by }) => by),
  wards: world.wards.map(({ health, safe }) => ({ health, safe })),
  alerts: world.alerts,
  outcome: world.outcome,
})

const TALK: Record<GuardState, GuardSituation> = { calm: 'relieved', suspicion: 'puzzled', alert: 'shout', search: 'mutter' }

// Tells what is to be heard from how the world changes, since that is all the players of a shared game receive.
export class Cues {
  private last: Snapshot | null = null
  private readonly radio = new RadioWatch()

  read(world: World): Cue[] {
    const before = this.last
    if (before && world.time === before.time && world.outcome === before.outcome) return []
    const now = snapshotOf(world, before)
    this.last = now
    const calls = this.radio.read(world)
    if (!before || now.time < before.time || now.time - before.time > LONGEST_GAP) return []
    return [
      ...this.steps(world, before, now),
      ...guardCues(world, before),
      ...drownings(world, before),
      ...specialistCues(world, before),
      ...wardCues(world, before),
      ...deviceCues(world, before),
      ...airlockCues(world, before),
      ...(calls.length ? [sound('radio-call')] : []),
      ...eventCues(world, before),
      ...outcomeCues(world, before),
    ]
  }

  private steps(world: World, before: Snapshot, now: Snapshot): Cue[] {
    const step = (gait: Gait, body: Body, was: Heard | undefined, is: Heard, crawling: boolean, stride: number, inWater = false): Cue[] => {
      if (!was) return []
      const gap = Math.hypot(body.x - was.x, body.y - was.y, body.z - was.z)
      if (gap === 0 || gap > LEAP) return []
      is.walked = was.walked + gap
      if (is.walked < stride) return []
      is.walked %= stride
      // Nothing strokes the void.
      if (inWater) return isInSpace(world.mission, body) ? [] : [{ kind: 'sound', name: 'swim', at: placeOf(body), gait }]
      const ground = body.climbed > 0 ? 'metal' : groundAt(world.mission, body)
      if (!crawling) return [{ kind: 'sound', name: `step-${ground}`, at: placeOf(body), gait }]
      return [{ kind: 'sound', name: ground === 'hard' || ground === 'metal' ? 'crawl-hard' : 'crawl-soft', at: placeOf(body), gait }]
    }
    return [
      ...world.specialists.flatMap((who) => {
        const stride = who.wet ? STRIDE.swim : who.crawling ? STRIDE.crawl : who.running ? STRIDE.run : STRIDE.walk
        return step('team', who, before.specialists.get(who.kind), now.specialists.get(who.kind)!, who.crawling, stride, who.wet)
      }),
      ...world.guards.flatMap((guard) => {
        if (guard.condition !== 'up' || guard.machine || isDog(guard) || guard.ride?.aboard || !isHeard(world, guard)) return []
        const stride = guard.state === 'alert' ? STRIDE.run : STRIDE.walk
        return step('guard', guard, before.guards.get(guard.id), now.guards.get(guard.id)!, false, stride)
      }),
    ]
  }
}

const sound = (name: EffectName, at: Place | null = null): Cue => ({ kind: 'sound', name, at: at && placeOf(at) })

const blowOn = (world: World, before: Snapshot, guard: Guard): EffectName | null => {
  if (world.traps.length < before.traps) return 'trap-snap'
  const byHand = world.specialists.some(
    (who) => (who.kind === 'infiltrator' || who.kind === 'handler') && near(who, guard, ARM_REACH + 0.2),
  )
  if (!byHand) return null
  return guard.condition === 'dead' ? 'knife' : 'stun'
}

const isAwake = ({ condition }: { condition: Heard['condition'] }) => condition === 'up' || condition === 'crying'

const machineCues = (machine: Guard, was: HeardGuard): Cue[] => {
  if (was.condition === 'up' && machine.condition !== 'up') return [sound('stone', machine)]
  return machine.state === 'alert' && was.state !== 'alert' ? [sound('beep', machine)] : []
}

const HANDLED = ['stripped', 'tied', 'gagged', 'looted'] as const

const guardCues = (world: World, before: Snapshot): Cue[] =>
  world.guards.flatMap((guard): Cue[] => {
    const was = before.guards.get(guard.id)
    if (!was) return []
    if (guard.machine) return machineCues(guard, was)
    if (isDog(guard)) {
      if (guard.carried !== was.carried) return [sound(guard.carried ? 'lift' : 'drop', guard)]
      return guard.state === 'alert' && was.state !== 'alert' ? [sound('bark', guard)] : []
    }
    const cues: Cue[] = []
    if (isAwake(was) && !isAwake(guard)) {
      const blow = blowOn(world, before, guard)
      cues.push(...(blow ? [sound(blow, guard)] : []), ...(was.condition === 'up' ? [sound('fall', guard)] : []))
    }
    if (guard.carried !== was.carried) cues.push(sound(guard.carried ? 'lift' : 'drop', guard))
    if (HANDLED.some((each) => guard[each] && !was[each])) cues.push(sound('cloth', guard))
    if (guard.condition === 'crying' && guard.cryIn > was.cryIn) cues.push({ kind: 'cry', guard: guard.id, at: placeOf(guard) })
    const turned = guard.condition === 'up' && was.condition === 'up' && guard.state !== was.state
    if (turned && isHeard(world, guard)) {
      cues.push({ kind: 'talk', guard: guard.id, situation: TALK[guard.state], at: placeOf(guard) })
    }
    return cues
  })

// A drowned guard is gone at once; reinforcements only leave, away from the water.
const drownings = (world: World, before: Snapshot): Cue[] =>
  [...before.guards].flatMap(([id, was]) => {
    const isGone = !world.guards.some((guard) => guard.id === id)
    const byDiver = world.specialists.some((who) => who.wet && Math.hypot(who.x - was.x, who.y - was.y) <= DROWN_REACH + 0.3)
    return isGone && byDiver ? [sound(isInSpace(world.mission, { ...was, level: levelOf(was) }) ? 'lift' : 'splash', was)] : []
  })

const levelOf = ({ z }: Place): number => Math.round(z / LEVEL_HEIGHT)

const airlockAt = (world: World, body: Body) => airlocksOf(world.mission).find((link) => isThrough(link, body))

const middleOf = ({ from, to }: Link): Place => ({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, z: heightOf(from.level) })

const direct = (name: EffectName, at: Place): Cue => ({ kind: 'sound', name, at, direct: true })

// Told from who has just started through, since guests know nothing of the way anyone takes.
const airlockCues = (world: World, before: Snapshot): Cue[] => {
  const entered = [
    ...world.specialists.filter((who) => before.specialists.get(who.kind)?.climbed === 0),
    ...world.guards.filter((guard) => before.guards.get(guard.id)?.climbed === 0 && isHeard(world, guard)),
  ].filter(({ climbed }) => climbed > 0)
  return entered.flatMap((body) => {
    const link = airlockAt(world, body)
    return link ? [direct('airlock', middleOf(link))] : []
  })
}

// The harm done by a lack of air comes at every step of the world, and is no blow.
const isChoking = (world: World, who: Specialist, health: number, seconds: number): boolean =>
  !!world.mission.airRooms && who.supply === 0 && health - who.health <= VACUUM.harm * seconds + 0.01

// How much health is lost between two warnings of who has no air left.
const CHOKING_STEP = 15

const airCues = (world: World, who: Specialist, was: HeardSpecialist): Cue[] => {
  if (!world.mission.airRooms) return []
  const low = LOW_AIR * world.mission.airSupply
  const ranLow = was.supply > low && who.supply <= low
  const ranOut = was.supply > 0 && who.supply === 0
  const isFading = who.supply === 0 && Math.ceil(who.health / CHOKING_STEP) < Math.ceil(was.health / CHOKING_STEP)
  return ranLow || ranOut || (isFading && who.condition === 'up') ? [sound('air-low')] : []
}

const specialistCues = (world: World, before: Snapshot): Cue[] =>
  world.specialists.flatMap((who): Cue[] => {
    const was = before.specialists.get(who.kind)
    if (!was) return []
    const cues: Cue[] = airCues(world, who, was)
    const isHit = who.health < was.health && !isChoking(world, who, was.health, world.time - before.time)
    const ranOut = !!world.mission.airRooms && was.supply > 0 && who.supply === 0
    if (isHit) cues.push(sound('hit', who))
    if (was.condition === 'up' && who.condition === 'down') {
      cues.push(sound('fall', who), { kind: 'reply', who: who.kind, situation: 'down' })
    } else if ((isHit || ranOut) && who.condition === 'up') cues.push({ kind: 'reply', who: who.kind, situation: 'hurt' })
    const started = who.worked > 0 && was.worked === 0
    const everySecond = Math.floor(who.worked) !== Math.floor(was.worked)
    if (who.order?.do === 'cut' && (started || everySecond)) cues.push(sound('cut', who))
    if (who.order?.do === 'disable' && (started || everySecond)) cues.push(sound('cut', who))
    if (who.order?.do === 'hack' && (started || everySecond)) cues.push(sound('hack', who))
    if (who.order?.do === 'refill' && (started || everySecond)) cues.push(sound('refill', who))
    if ((who.order?.do === 'heal' || who.order?.do === 'revive') && started) cues.push(sound('heal', who))
    return cues
  })

// A group speaks with one voice: at most one line a group at a time.
const wardCues = (world: World, before: Snapshot): Cue[] =>
  world.escorts.flatMap(({ by, taken }, group): Cue[] => {
    const members = world.wards.filter((ward) => ward.group === group)
    const changed = (isNews: (now: (typeof members)[number], was: Snapshot['wards'][number]) => boolean) =>
      members.find((ward) => !!before.wards[ward.id] && isNews(ward, before.wards[ward.id]!))
    const said = (situation: WardSituation, ward = members.find(isLeadable)): Cue[] =>
      ward ? [{ kind: 'ward', group, situation, at: highOf(ward) }] : []
    const hurt = changed((ward, was) => ward.health < was.health)
    if (hurt) return said('hurt', hurt)
    const safe = changed((ward, was) => ward.safe && !was.safe)
    if (safe) return said('safe', safe)
    if (taken && world.alerts > before.alerts) return said('spotted')
    const was = before.escorts[group]
    if (by === was || was === undefined) return []
    return said(by ? 'follow' : 'wait')
  })

const deviceCues = (world: World, before: Snapshot): Cue[] => {
  const cues: Cue[] = []
  const flying = world.grenades.at(-1)
  if (world.cuts.length > before.cuts) {
    const { level, opening } = world.cuts.at(-1)!
    cues.push(sound('cut', { ...opening.a, z: heightOf(level) }))
  }
  const locked = world.lockedAirlocks.join()
  if (locked !== before.airlocks) {
    const was = new Set(before.airlocks.split(',').filter(Boolean).map(Number))
    const links = airlocksOf(world.mission)
    for (const [i, link] of links.entries()) {
      if (was.has(i) !== world.lockedAirlocks.includes(i)) cues.push(direct('airlock-lock', middleOf(link)))
    }
  }
  if (disabledIn(world) > before.disabled) {
    const technician = world.specialists.find(({ kind }) => kind === 'technician')
    if (technician) cues.push(sound('unlock', technician))
  }
  if (world.traps.length > before.traps) cues.push(sound('trap-set', highOf(world.traps.at(-1)!)))
  if (flying && world.grenades.length > before.grenades) cues.push(sound('throw', flying.from))
  for (const charge of world.charges) {
    const left = before.charges.get(chargeKey(charge))
    if (left === undefined) cues.push(sound('charge-set', highOf(charge)))
    else if (Math.floor(left) !== Math.floor(charge.left)) cues.push(sound('beep', highOf(charge)))
  }
  return cues
}

const highOf = ({ level, x, y }: { level: number; x: number; y: number }): Place => ({ x, y, z: heightOf(level) })

const eventCues = (world: World, before: Snapshot): Cue[] => {
  const isNew = ({ age }: { age: number }) => world.time - age > before.time + ROUNDING
  // A breach is told as a whole, its blast included.
  const breached = world.breaches.slice(before.breaches).map((panel) => highOf(world.mission.panels[panel]!.inside))
  const isBreach = ({ x, y }: Place) => breached.some((at) => at.x === x && at.y === y)
  const isRail = world.mission.era === '2350'
  return [
    ...breached.map((at) => direct('breach', at)),
    ...world.shots.filter(isNew).map(({ from, weapon }) => sound(weapon === 'rifle' && isRail ? 'railgun' : weapon, from)),
    ...world.blasts.filter((blast) => isNew(blast) && !isBreach(blast)).map((blast) => sound('explosion', blast)),
    ...world.holograms.filter(({ left }) => isNew({ age: HOLOGRAM.seconds - left })).map((each) => sound('hologram', highOf(each))),
    ...world.noises.filter((noise) => noise.radius === STONE.heard && isNew(noise)).map((noise) => sound('stone', noise)),
    ...world.pulses.filter(isNew).map((pulse) => sound('pulse', pulse)),
  ]
}

const outcomeCues = (world: World, before: Snapshot): Cue[] => {
  const cues = world.done.flatMap((done, i): Cue[] => {
    if (!done || before.done[i]) return []
    const objective = world.mission.objectives[i]!
    if (objective.kind !== 'take') return [sound('objective')]
    const at = highOf(objective.at)
    const [taker] = world.specialists.filter(({ condition }) => condition === 'up').sort((a, b) => distance(a, at) - distance(b, at))
    return [sound('take', at), sound('objective'), ...(taker ? [{ kind: 'reply', who: taker.kind, situation: 'done' } as const] : [])]
  })
  if (world.outcome !== before.outcome && world.outcome !== 'playing') cues.push(sound(world.outcome))
  return cues
}
