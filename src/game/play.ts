import { language } from '../i18n/texts'
import { countStarted, countWon } from '../monitoring/missionMetrics'
import { angleGap } from '../shared/geometry/angle'
import { distance, type Point } from '../shared/geometry/polygon'
import { compile, type Mission } from '../shared/mission/compile'
import { withoutIntonation } from '../shared/mission/intonation'
import type { MissionJson, SpecialistKind, Spot } from '../shared/mission/schema'
import { type Body, heightOf } from '../shared/world/body'
import { ABILITIES, type Ability, abilitiesOf, type Command, type Use } from '../shared/world/commands'
import type { Guard } from '../shared/world/guard'
import { type Medal, medalsOf } from '../shared/world/medals'
import { isAhead, stepsOf } from '../shared/world/plan'
import { isFull, lastNamed, type SaveOutline } from '../shared/world/saveTree'
import type { Specialist, Uniform } from '../shared/world/specialist'
import type { Outcome, World } from '../shared/world/world'
import type { Situation } from '../sound/catalog'
import { Soundscape } from '../sound/soundscape'
import type { Driver } from './driver'
import { listenGestures } from './gestures'
import { Intro, placeOf, type ShotSubject, shotsOf } from './intro'
import { LessonDriver, type LessonStep } from './lesson'
import { LocalDriver } from './localDriver'
import { keepMedals } from './medalBox'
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
// Shown only when there is someone or something to use them on.
const OCCASIONAL: Ability[] = ['tie', 'take', 'heal', 'revive', 'drown']

// How fast the view goes to what a lesson shows, per second.
const GLIDE = 3

export type Notice = 'unreachable' | 'noTarget' | 'missed' | 'gone' | 'notYours' | 'saved' | 'savesFull' | 'notSaved' | 'loaded'

export interface PlayState {
  team: {
    kind: SpecialistKind
    level: number
    condition: Specialist['condition']
    health: number
    downLeft: number
    crawling: boolean
    wet: boolean
    air: number
    carrying: boolean
    uniform: Uniform | null
    exposure: number
    waiting: boolean
    planned: Command['do'] | null
    mine: boolean
  }[]
  selected: number
  abilities: { ability: Ability; able: boolean; left: number | null }[]
  armed: Ability | null
  // Whether the target is chosen and waits for a confirmation.
  confirming: boolean
  // Whether what the player asks is kept for the plan.
  planning: boolean
  saves: SaveOutline
  shared: boolean
  viewed: number
  levels: number
  conesShown: boolean
  sightShown: boolean
  paused: boolean
  started: boolean
  // What the introduction is showing.
  intro: ShotSubject | null
  notice: Notice | null
  alarm: boolean
  sealed: boolean
  objectives: { index: number; done: boolean }[]
  outcome: Outcome
  // What a lesson is showing.
  lesson: { step: LessonStep | null; number: number; count: number; reading: boolean; hurried: boolean; crawling: boolean } | null
  summary: { seconds: number; alerts: number; alarms: number; killed: number; stunned: number; saves: number; medals: Medal[] } | null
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
  readonly mission: Mission
  private readonly driver: Driver
  // Set when the game is a lesson to be watched.
  private readonly guide: LessonDriver | null
  private intro: Intro | null = null
  // Takes the taps on the map in place of the game, to close a panel.
  onTapAside: (() => void) | null = null
  private closedByTap = false
  private readonly listeners = new Set<() => void>()
  private stage: Stage | null = null
  private soundscape: Soundscape | null = null
  // The last order of a lesson that was answered.
  private answered = -1
  private selected = 0
  private viewed = 0
  private followed = 0
  private conesShown = true
  private sightShown = false
  // The only guard whose cone is shown, after a long press on them.
  private watched: number | null = null
  private armed: Ability | null = null
  private pending: Use | null = null
  private planning = false
  private paused: boolean
  private started: boolean
  private notice: { text: Notice; until: number } | null = null
  private clock = 0
  private state: PlayState

  constructor(
    readonly json: MissionJson,
    driver?: Driver,
    introduced = false,
  ) {
    this.mission = compile(json)
    this.driver = driver ?? new LocalDriver(this.mission)
    this.guide = this.driver instanceof LessonDriver ? this.driver : null
    this.paused = !this.driver.shared && !this.guide
    this.started = this.driver.shared || !!this.guide || this.world.time > 0
    this.selected = Math.max(
      0,
      this.world.specialists.findIndex(({ kind }) => this.driver.owns(kind)),
    )
    this.follow()
    const untouched = this.world.specialists.every(({ waiting }) => waiting)
    if (introduced && untouched && (this.driver.shared || !this.started)) {
      this.intro = new Intro(shotsOf(json, withoutIntonation(json.briefing?.[language] ?? '').length))
    }
    this.state = this.describe()
  }

  get world(): World {
    return this.driver.world
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getState = (): PlayState => this.state

  attach(canvas: HTMLCanvasElement): () => void {
    const stage = new Stage(canvas, this.mission)
    this.stage = stage
    this.soundscape = new Soundscape(this.mission)
    stage.centreOn(this.current)
    if (this.intro) this.intro.still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const release = listenGestures(canvas, {
      tap: (at, touch, double) => this.tap(at, touch ? 'touch' : 'mouse', double),
      hold: (at) => this.watch(at),
      drag: (dx, dy) => stage.pan(dx, dy),
      zoom: (factor, at) => stage.zoom(factor, at),
      rotate: (quarters) => stage.rotate(quarters),
    })
    const hide = () => {
      if (!document.hidden) return
      this.pause()
      this.keep()
    }
    document.addEventListener('visibilitychange', hide)
    let last = performance.now()
    let request = 0
    const draw = (now: number) => {
      // The first frame may be dated from before the stage was built.
      this.frame(stage, Math.max(0, Math.min(LONGEST_FRAME, (now - last) / 1000)))
      last = now
      request = requestAnimationFrame(draw)
    }
    request = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(request)
      document.removeEventListener('visibilitychange', hide)
      this.keep()
      release()
      stage.dispose()
      this.stage = null
      this.soundscape?.dispose()
      this.soundscape = null
    }
  }

  // Alone, leaving the game keeps it for later.
  private keep(): void {
    if (this.started) this.driver.leave?.()
  }

  // The next game starts over, in a branch of its own.
  abandon(): void {
    this.started = false
    this.driver.abandon?.()
  }

  nextShot(): void {
    this.intro?.next()
  }

  skipIntro(): void {
    this.intro?.skip()
  }

  resume(): void {
    if (!this.started) countStarted(this.json)
    this.started = true
    this.paused = false
    this.refresh()
  }

  pause(): void {
    this.paused = !this.driver.shared
    this.refresh()
  }

  // A second selection of the same specialist brings the view back on them.
  select(index: number): void {
    if (index === this.selected) this.stage?.centreOn(this.current)
    this.selected = index
    this.disarm()
    this.follow()
    if (!this.paused && this.current.condition === 'up' && this.driver.owns(this.current.kind)) this.reply('select')
    this.refresh()
  }

  viewLevel(level: number): void {
    this.viewed = Math.max(0, Math.min(this.mission.levels.length - 1, level))
    this.refresh()
  }

  toggleCrawl(): void {
    this.perform({ do: 'crawl' })
    this.refresh()
  }

  togglePlanning(): void {
    this.planning = !this.planning
    this.disarm()
    this.refresh()
  }

  // Launches what is prepared, or forgets it.
  launch(): void {
    this.driver.request({ do: 'launch' })
    this.planning = false
    this.refresh()
  }

  forget(): void {
    const { kind } = this.current
    const last = stepsOf(this.world.plan, kind).at(-1)
    if (last) this.driver.request({ do: 'forget', kind, step: last.id })
    this.refresh()
  }

  save(): void {
    if (isFull(this.driver.saves)) this.say('savesFull')
    else this.say(this.driver.request({ do: 'save' }) ? 'saved' : 'notSaved')
    this.refresh()
  }

  // The last named save of the branch, unless told which one.
  load(save = lastNamed(this.driver.saves)): void {
    if (save === null) return
    this.disarm()
    if (this.driver.request({ do: 'load', save }) && !this.driver.shared) {
      this.started = true
      this.say('loaded')
    }
    this.follow()
    this.refresh()
  }

  renameSave(save: number, name: string): void {
    this.driver.request({ do: 'rename', save, name })
    this.refresh()
  }

  removeSave(save: number): void {
    this.driver.request({ do: 'remove', save })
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
    if (this.paused || !this.driver.owns(this.current.kind) || !this.world.can(this.current.kind, ability)) return
    if (this.armed === ability) {
      this.disarm()
      return this.refresh()
    }
    this.disarm()
    const candidates = this.world.targetsFor(this.current.kind, ability)
    if (!this.isAimedAtGround(ability) && !candidates.length) {
      this.say('noTarget')
      this.reply('refuse')
    } else {
      this.armed = ability
      // Nothing to choose from.
      if (candidates.length === 1 && ABILITIES[ability].on !== 'guard') this.choose({ do: ability, target: candidates[0]!.target })
    }
    this.refresh()
  }

  // In a lesson, goes straight to the next order.
  skip(): void {
    if (this.paused) this.resume()
    this.guide?.skip()
  }

  dropBody(): void {
    this.perform({ do: 'drop' })
    this.refresh()
  }

  confirm(): void {
    if (!this.pending) return
    if (!this.perform(this.pending)) this.say('gone')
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

  // Where what waits for a confirmation is drawn, at the waist of a guard.
  targetOnScreen = (): Point | null => {
    if (!this.pending || !this.stage) return null
    const [target] = this.targets()
    if (!target) return null
    return this.stage.toScreen(target, target.z + ('guard' in this.pending.target ? 0.8 : 0))
  }

  slide = (dx: number, dy: number): void => this.stage?.pan(dx, dy)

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

  // Asks for it now, or keeps it for the plan.
  private perform(command: Command): boolean {
    const { kind } = this.current
    const accepted = this.driver.request(this.planning ? { do: 'prepare', kind, command, after: null } : { do: 'order', kind, command })
    if (this.driver.owns(kind)) this.reply(accepted ? 'accept' : 'refuse')
    return accepted
  }

  private reply(situation: Situation): void {
    this.soundscape?.reply(this.world, this.current.kind, situation)
  }

  private isAimedAtGround(ability: Ability): boolean {
    return ABILITIES[ability].on === 'ground' || ABILITIES[ability].on === 'fence'
  }

  private choose(use: Use): void {
    this.notice = null
    this.pending = use
    if (!ABILITIES[use.do].confirm || this.planning) this.confirm()
  }

  private tap(at: Point, pointer: 'touch' | 'mouse', double: boolean): void {
    // The second tap of a double one must not make someone run.
    const isEcho = double && this.closedByTap
    this.closedByTap = !!this.onTapAside
    if (this.onTapAside) return this.onTapAside()
    if (isEcho) return
    if (this.guide || this.paused || this.world.outcome !== 'playing' || !this.stage) return
    if (this.armed !== null) return this.aim(at, AIM_REACH[pointer])
    const mates = this.world.specialists
      .map((body, id) => ({ id, body }))
      .filter(({ id, body }) => id !== this.selected && body.level <= this.viewed)
    const mate = this.closest(at, mates, Math.min(SELECT_REACH[pointer], REACH_IN_CELLS / this.stage.unitsPerPixel))
    if (mate && !double) return this.select(mate.id)
    const spot = this.stage.spotAt(at, this.viewed)
    if (!spot || this.current.condition !== 'up') return
    if (!this.driver.owns(this.current.kind)) {
      this.say('notYours')
      return this.refresh()
    }
    if (this.perform({ do: 'walk', to: this.throughLink(spot), running: double })) this.notice = null
    else this.say('unreachable')
    this.refresh()
  }

  private aim(at: Point, reach: number): void {
    const ability = this.armed!
    if (this.isAimedAtGround(ability)) {
      const spot = this.stage?.spotAt(at, this.viewed)
      if (spot) this.choose({ do: ability, target: { at: spot } })
    } else {
      const targets = this.world.targetsFor(this.current.kind, ability).map((body) => ({ body, target: body.target }))
      const chosen = this.closest(at, targets, reach)
      if (chosen) this.choose({ do: ability, target: chosen.target })
      // Tapping beside closes the menu around a target.
      else if (this.pending) this.disarm()
      else this.say('missed')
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

  private closest<T extends { body: Spot & { z: number } }>(at: Point, among: T[], reach: number): T | undefined {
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
    const slowed = this.armed !== null && !this.driver.shared && !this.guide
    const t = this.driver.advance(this.paused ? 0 : seconds * (slowed ? AIM_PACE : 1))
    if (this.guide && !this.paused) this.present(this.guide, stage, seconds)
    if (this.current.level !== this.followed) this.follow()
    if (this.intro) this.introduce(this.intro, stage, seconds)
    if (this.armed !== null && !this.world.can(this.current.kind, this.armed)) this.disarm()
    if (!this.world.guards.some(({ id, condition }) => id === this.watched && condition === 'up')) this.watched = null
    this.refresh()

    const { world } = this
    const { before } = this.driver
    const guards = world.guards.map((guard) => blend(before.guards.get(guard.id), guard, t))
    stage.render(
      {
        world,
        specialists: world.specialists.map((who, i) => blend(before.specialists[i], who, t)),
        guards,
        vehicles: world.vehicles.map((vehicle, i) => blend(before.vehicles[i], vehicle, t)),
        coned: guards.filter((guard) => this.hasCone(guard)),
        targets: this.targets(),
        planned: this.planned(),
        range: this.armed !== null && ABILITIES[this.armed].far ? ABILITIES[this.armed].reach : null,
        selected: this.selected,
        viewed: this.viewed,
        sightShown: this.sightShown,
        time: this.clock,
      },
      seconds,
    )
    this.soundscape?.update({
      world,
      ear: stage.ear,
      centre: { ...stage.centre, z: heightOf(this.viewed) },
      seconds,
      // The introduction already lets the surroundings be heard.
      paused: this.paused && !this.intro,
      hurried: !!this.guide?.hurried,
      owns: (kind) => this.driver.owns(kind),
    })
  }

  private introduce(intro: Intro, stage: Stage, seconds: number): void {
    intro.advance(seconds)
    stage.look(intro.view)
    this.viewed = intro.view.level
    if (!intro.over) return
    this.intro = null
    this.follow()
  }

  // Shows an order as if the player were about to give it, and keeps who gets it in view.
  private present({ steps, index, reading }: LessonDriver, stage: Stage, seconds: number): void {
    const step = steps[index]
    if (!step) return
    this.selected = this.world.specialists.findIndex(({ kind }) => kind === step.who)
    if (!reading && index !== this.answered) {
      this.answered = index
      this.reply('accept')
    }
    this.disarm()
    if (reading && 'target' in step.command) {
      this.armed = step.command.do
      this.pending = step.command
    }
    const [goal = this.current] = this.targets()
    const near = 1 - Math.exp(-seconds * GLIDE)
    const towards = (from: number, a: number, b: number) => from + ((a + b) / 2 - from) * near
    stage.centreOn({
      x: towards(stage.centre.x, this.current.x, goal.x),
      y: towards(stage.centre.y, this.current.y, goal.y),
    })
  }

  private targets(): (Point & { z: number })[] {
    const subject = this.intro?.shot.subject
    if (subject?.kind === 'objective') {
      const place = placeOf(this.json.objectives[subject.index]!)
      return place ? [this.highOf(place)] : []
    }
    const shown = this.guide?.reading ? this.guide.steps[this.guide.index]!.command : null
    if (shown?.do === 'walk') return [this.highOf(shown.to)]
    if (this.pending && 'at' in this.pending.target) return [this.highOf(this.pending.target.at)]
    if (this.armed === null) return []
    const chosen = JSON.stringify(this.pending?.target)
    return this.world.targetsFor(this.current.kind, this.armed).filter(({ target }) => !this.pending || JSON.stringify(target) === chosen)
  }

  // Where the prepared actions take place, for those that have a place.
  private planned(): (Point & { z: number })[] {
    return stepsOf(this.world.plan).flatMap(({ command }) => {
      if (command.do === 'walk') return [this.highOf(command.to)]
      if (!('target' in command)) return []
      if ('at' in command.target) return [this.highOf(command.target.at)]
      if (!('guard' in command.target)) return []
      const { guard } = command.target
      const known = this.world.sightings.get(guard)
      return known ? [known] : []
    })
  }

  private highOf({ level, x, y }: Spot): Point & { z: number } {
    return { x, y, z: heightOf(level) }
  }

  private hasCone({ id, condition }: Guard): boolean {
    if (condition !== 'up' || !this.world.sightings.get(id)?.visible) return false
    return this.watched === null ? this.conesShown : id === this.watched
  }

  private describe(): PlayState {
    const { world } = this
    const { specialists, outcome, played, alerts, alarms, alarmLeft, sealed, killed, stunned, saves } = world
    const { kind: own, supplies } = this.current
    return {
      team: specialists.map(({ kind, level, condition, health, downLeft, crawling, wet, air, carrying, uniform, exposure, waiting }) => ({
        kind,
        level,
        condition,
        health,
        downLeft: Math.ceil(downLeft),
        crawling,
        wet,
        air: Math.round(air * 10) / 10,
        carrying: carrying !== null,
        uniform,
        waiting,
        exposure: Math.round(exposure * 10) / 10,
        planned: stepsOf(world.plan, kind).find(isAhead)?.command.do ?? null,
        mine: this.driver.owns(kind),
      })),
      selected: this.selected,
      abilities: abilitiesOf(own)
        .filter((ability) => !OCCASIONAL.includes(ability) || world.targetsFor(own, ability).length)
        .map((ability) => {
          const { supply } = ABILITIES[ability]
          return { ability, able: this.driver.owns(own) && world.can(own, ability), left: supply ? supplies[supply] : null }
        }),
      armed: this.armed,
      confirming: this.pending !== null && !!ABILITIES[this.pending.do].confirm,
      planning: this.planning,
      saves: this.driver.saves,
      shared: this.driver.shared,
      viewed: this.viewed,
      levels: this.mission.levels.length,
      conesShown: this.conesShown,
      sightShown: this.sightShown,
      paused: this.paused,
      started: this.started,
      intro: this.intro?.shot.subject ?? null,
      notice: this.notice && this.clock < this.notice.until ? this.notice.text : null,
      alarm: alarmLeft > 0,
      sealed,
      objectives: world.mission.objectives.map((_, index) => ({ index, done: world.isDone(index) })),
      outcome,
      lesson: this.guide && this.describeLesson(this.guide),
      summary:
        outcome === 'playing'
          ? null
          : { seconds: Math.round(played), alerts, alarms, killed, stunned, saves, medals: medalsOf(world, this.json.par) },
    }
  }

  private describeLesson({ steps, index, reading, hurried }: LessonDriver): PlayState['lesson'] {
    const crawling = this.current.crawling
    return { step: steps[index] ?? null, number: index + 1, count: steps.length, reading, hurried, crawling }
  }

  private refresh(): void {
    const next = this.describe()
    if (JSON.stringify(next) === JSON.stringify(this.state)) return
    if (!this.guide && next.outcome === 'won' && this.state.outcome !== 'won') {
      keepMedals(this.mission.id, next.summary!.medals)
      // The host counts a shared game, once for all its players.
      if (!this.driver.shared) countWon(this.json)
    }
    this.state = next
    for (const listener of this.listeners) listener()
  }
}
