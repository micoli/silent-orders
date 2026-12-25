import { angleGap } from '../shared/geometry/angle'
import { distance, type Point } from '../shared/geometry/polygon'
import { compile, type Mission } from '../shared/mission/compile'
import type { MissionJson, SpecialistKind, Spot } from '../shared/mission/schema'
import type { Body } from '../shared/world/body'
import type { Guard } from '../shared/world/guard'
import { TICK_SECONDS } from '../shared/world/rules'
import { type Ability, abilitiesOf, type Specialist } from '../shared/world/specialist'
import { type Outcome, World } from '../shared/world/world'
import { listenGestures } from './gestures'
import { Stage } from './stage'

const SELECT_REACH = { touch: 26, mouse: 16 }
const AIM_REACH = { touch: 64, mouse: 34 }
// Seen from afar, a finger covers several cells: the ground next to a teammate must stay within reach.
const REACH_IN_CELLS = 0.6
const LINK_REACH = 0.75
const LONGEST_FRAME = 0.25
const NOTICE_SECONDS = 2.5
// Alone, time slows down while choosing a target.
const AIM_PACE = 0.3
const TO_CONFIRM: Ability[] = ['knife']

export type Notice = 'unreachable' | 'noTarget' | 'missed' | 'gone'

export interface PlayState {
  team: {
    kind: SpecialistKind
    level: number
    condition: Specialist['condition']
    health: number
    downLeft: number
    crawling: boolean
    carrying: boolean
  }[]
  selected: number
  abilities: Ability[]
  armed: Ability | null
  // Whether the target is chosen and waits for a confirmation.
  confirming: boolean
  viewed: number
  levels: number
  conesShown: boolean
  sightShown: boolean
  paused: boolean
  started: boolean
  notice: Notice | null
  alarm: boolean
  sealed: boolean
  outcome: Outcome
  summary: { seconds: number; alerts: number; alarms: number } | null
}

const blend = <T extends Body>(before: T | undefined, after: T, t: number): T => {
  if (!before) return after
  return {
    ...after,
    x: before.x + (after.x - before.x) * t,
    y: before.y + (after.y - before.y) * t,
    z: before.z + (after.z - before.z) * t,
    facing: before.facing + angleGap(after.facing, before.facing) * t,
  }
}

// One player's view of a mission: what is selected and shown, on top of the world that holds the rules.
export class Play {
  readonly world: World
  private readonly mission: Mission
  private readonly listeners = new Set<() => void>()
  private stage: Stage | null = null
  private before: { specialists: Specialist[]; guards: Map<number, Guard> }
  private selected = 0
  private viewed = 0
  private followed = 0
  private conesShown = true
  private sightShown = false
  // The only guard whose cone is shown, after a long press on them.
  private watched: number | null = null
  private armed: Ability | null = null
  private pending: number | null = null
  private paused = true
  private started = false
  private notice: { text: Notice; until: number } | null = null
  private clock = 0
  private owed = 0
  private state: PlayState

  constructor(json: MissionJson) {
    this.mission = compile(json)
    this.world = new World(this.mission)
    this.before = this.copy()
    this.follow()
    this.state = this.describe()
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getState = (): PlayState => this.state

  attach(canvas: HTMLCanvasElement): () => void {
    const stage = new Stage(canvas, this.mission)
    this.stage = stage
    stage.centreOn(this.current)
    const release = listenGestures(canvas, {
      tap: (at, touch, double) => this.tap(at, touch ? 'touch' : 'mouse', double),
      hold: (at) => this.watch(at),
      drag: (dx, dy) => stage.pan(dx, dy),
      zoom: (factor) => stage.zoom(factor),
      rotate: (quarters) => stage.rotate(quarters),
    })
    const hide = () => {
      if (document.hidden) this.pause()
    }
    document.addEventListener('visibilitychange', hide)
    let last = performance.now()
    let request = 0
    const draw = (now: number) => {
      this.frame(stage, Math.min(LONGEST_FRAME, (now - last) / 1000))
      last = now
      request = requestAnimationFrame(draw)
    }
    request = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(request)
      document.removeEventListener('visibilitychange', hide)
      release()
      stage.dispose()
      this.stage = null
    }
  }

  resume(): void {
    this.started = true
    this.paused = false
    this.refresh()
  }

  pause(): void {
    this.paused = true
    this.refresh()
  }

  // A second selection of the same specialist brings the view back on them.
  select(index: number): void {
    if (index === this.selected) this.stage?.centreOn(this.current)
    this.selected = index
    this.disarm()
    this.follow()
    this.refresh()
  }

  viewLevel(level: number): void {
    this.viewed = Math.max(0, Math.min(this.mission.levels.length - 1, level))
    this.refresh()
  }

  toggleCrawl(): void {
    this.world.toggleCrawl(this.current.kind)
    this.refresh()
  }

  toggleSight(): void {
    this.sightShown = !this.sightShown
    this.refresh()
  }

  toggleCones(): void {
    this.conesShown = this.watched !== null || !this.conesShown
    this.watched = null
    this.refresh()
  }

  rotate(quarters: number): void {
    this.stage?.rotate(quarters)
  }

  use(ability: Ability): void {
    if (this.paused || !abilitiesOf(this.current.kind).includes(ability)) return
    if (ability === 'carry' && this.current.carrying !== null) this.world.drop(this.current.kind)
    else if (this.armed === ability) this.disarm()
    else {
      this.disarm()
      if (this.candidates(ability).length) this.armed = ability
      else this.say('noTarget')
    }
    this.refresh()
  }

  confirm(): void {
    if (this.armed === null || this.pending === null) return
    const target = this.candidates(this.armed).find(({ id }) => id === this.pending)
    if (!target?.act()) this.say('gone')
    this.disarm()
    this.refresh()
  }

  cancel(): void {
    this.disarm()
    this.refresh()
  }

  // Exposed for checks on screen, where a test must know where to tap.
  screenOf(spot: Spot): Point | null {
    return this.stage?.toScreen(spot, this.mission.levels[spot.level]!.base) ?? null
  }

  private get current(): Specialist {
    return this.world.specialists[this.selected]!
  }

  private follow(): void {
    this.followed = this.current.level
    this.viewed = this.followed
  }

  private disarm(): void {
    this.armed = null
    this.pending = null
  }

  private say(text: Notice): void {
    this.notice = { text, until: this.clock + NOTICE_SECONDS }
  }

  private copy() {
    return {
      specialists: this.world.specialists.map((who) => ({ ...who })),
      guards: new Map(this.world.guards.map((guard) => [guard.id, { ...guard }])),
    }
  }

  // Who an ability can be used on now, and what using it on them does.
  private candidates(ability: Ability): { id: number; body: Body; act: () => boolean }[] {
    const { kind } = this.current
    if (ability === 'revive') {
      return this.world.teammatesFor(kind, ability).map((mate) => ({
        id: this.world.specialists.indexOf(mate),
        body: mate,
        act: () => this.world.revive(kind, mate.kind),
      }))
    }
    return this.world.guardsFor(kind, ability).map((guard) => ({
      id: guard.id,
      body: guard,
      act: () => this.world.useOnGuard(kind, ability, guard.id),
    }))
  }

  private tap(at: Point, pointer: 'touch' | 'mouse', double: boolean): void {
    if (this.paused || this.world.outcome !== 'playing' || !this.stage) return
    if (this.armed !== null) return this.aim(at, AIM_REACH[pointer])
    const mates = this.world.specialists
      .map((body, id) => ({ id, body }))
      .filter(({ id, body }) => id !== this.selected && body.level <= this.viewed)
    const mate = this.closest(at, mates, Math.min(SELECT_REACH[pointer], REACH_IN_CELLS / this.stage.unitsPerPixel))
    if (mate && !double) return this.select(mate.id)
    const spot = this.stage.spotAt(at, this.viewed)
    if (!spot || this.current.condition !== 'up') return
    if (this.world.walkTo(this.current.kind, this.throughLink(spot), double)) this.notice = null
    else this.say('unreachable')
    this.refresh()
  }

  private aim(at: Point, reach: number): void {
    const target = this.closest(at, this.candidates(this.armed!), reach)
    if (!target) this.say('missed')
    else {
      this.notice = null
      this.pending = target.id
      if (!TO_CONFIRM.includes(this.armed!)) return this.confirm()
    }
    this.refresh()
  }

  private watch(at: Point): void {
    if (!this.stage) return
    const guards = this.world.guards
      .filter(({ id, condition }) => condition === 'up' && this.world.sightings.get(id)?.visible)
      .map((body) => ({ id: body.id, body }))
    const guard = this.closest(at, guards, AIM_REACH.touch)
    this.watched = !guard || guard.id === this.watched ? null : guard.id
  }

  private closest<T extends { body: Body }>(at: Point, among: T[], reach: number): T | undefined {
    const gapTo = ({ body }: T) => Math.min(...[0.1, 0.6, 1.1].map((height) => distance(at, this.stage!.toScreen(body, body.z + height))))
    return among
      .map((each) => ({ each, gap: gapTo(each) }))
      .filter(({ gap }) => gap <= reach)
      .sort((a, b) => a.gap - b.gap)[0]?.each
  }

  // Tapping the end of a ladder or of stairs on the specialist's level goes through it.
  private throughLink(spot: Spot): Spot {
    for (const { from, to } of this.mission.links) {
      if (this.isAt(from, spot)) return to
      if (this.isAt(to, spot)) return from
    }
    return spot
  }

  private isAt(end: Spot, spot: Spot): boolean {
    return end.level === spot.level && spot.level === this.current.level && distance(end, spot) <= LINK_REACH
  }

  private frame(stage: Stage, seconds: number): void {
    this.clock += seconds
    if (!this.paused) this.owed += seconds * (this.armed === null ? 1 : AIM_PACE)
    while (this.owed >= TICK_SECONDS) {
      this.before = this.copy()
      this.world.step(TICK_SECONDS)
      this.owed -= TICK_SECONDS
    }
    if (this.current.level !== this.followed) this.follow()
    if (this.armed !== null && !this.candidates(this.armed).length) this.disarm()
    if (!this.world.guards.some(({ id, condition }) => id === this.watched && condition === 'up')) this.watched = null
    this.refresh()

    const { world } = this
    const t = this.owed / TICK_SECONDS
    const guards = world.guards.map((guard) => blend(this.before.guards.get(guard.id), guard, t))
    const targets = this.armed === null ? [] : this.candidates(this.armed)
    stage.render(
      {
        specialists: world.specialists.map((who, i) => blend(this.before.specialists[i], who, t)),
        guards,
        sightings: world.sightings,
        coned: guards.filter((guard) => this.hasCone(guard)),
        targets: targets.filter(({ id }) => this.pending === null || id === this.pending).map(({ body }) => body),
        shots: world.shots,
        noises: world.noises,
        selected: this.selected,
        viewed: this.viewed,
        sightShown: this.sightShown,
        time: this.clock,
      },
      seconds,
    )
  }

  private hasCone({ id, condition }: Guard): boolean {
    if (condition !== 'up' || !this.world.sightings.get(id)?.visible) return false
    return this.watched === null ? this.conesShown : id === this.watched
  }

  private describe(): PlayState {
    const { specialists, outcome, time, alerts, alarms, alarmLeft, sealed } = this.world
    return {
      team: specialists.map(({ kind, level, condition, health, downLeft, crawling, carrying }) => ({
        kind,
        level,
        condition,
        health,
        downLeft: Math.ceil(downLeft),
        crawling,
        carrying: carrying !== null,
      })),
      selected: this.selected,
      abilities: abilitiesOf(this.current.kind),
      armed: this.armed,
      confirming: this.pending !== null,
      viewed: this.viewed,
      levels: this.mission.levels.length,
      conesShown: this.conesShown,
      sightShown: this.sightShown,
      paused: this.paused,
      started: this.started,
      notice: this.notice && this.clock < this.notice.until ? this.notice.text : null,
      alarm: alarmLeft > 0,
      sealed,
      outcome,
      summary: outcome === 'playing' ? null : { seconds: Math.round(time), alerts, alarms },
    }
  }

  private refresh(): void {
    const next = this.describe()
    if (JSON.stringify(next) === JSON.stringify(this.state)) return
    this.state = next
    for (const listener of this.listeners) listener()
  }
}
