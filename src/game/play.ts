import { language } from '../i18n/texts'
import { countStarted, countWon } from '../monitoring/missionMetrics'
import { angleGap } from '../shared/geometry/angle'
import { distance, type Point } from '../shared/geometry/polygon'
import { compile, isInSpace, isInVacuum, type Mission, sameSide } from '../shared/mission/compile'
import { withoutIntonation } from '../shared/mission/intonation'
import { missionById } from '../shared/mission/missions'
import type { MissionJson, SpecialistKind, Spot } from '../shared/mission/schema'
import { spreadAround } from '../shared/space/spread'
import { type Body, heightOf, near } from '../shared/world/body'
import { ABILITIES, type Ability, abilitiesOf, type Command, type Target, type Use } from '../shared/world/commands'
import { isBlended, passersAt } from '../shared/world/crowd'
import { announcedBy } from '../shared/world/events'
import type { Guard } from '../shared/world/guard'
import type { Loot } from '../shared/world/loot'
import { type Medal, medalsOf } from '../shared/world/medals'
import { type Candidate, isProspect } from '../shared/world/orders'
import { isAhead, isFinished, isStep, type Step, stepsOf } from '../shared/world/plan'
import { TICK_SECONDS } from '../shared/world/rules'
import { isFull, lastNamed, type SaveOutline } from '../shared/world/saveTree'
import type { Specialist, Uniform } from '../shared/world/specialist'
import { strollersAt } from '../shared/world/strollers'
import { isLedBy } from '../shared/world/ward'
import type { Outcome, World } from '../shared/world/world'
import type { Situation } from '../sound/catalog'
import { Soundscape } from '../sound/soundscape'
import { type AirCost, airCostOf, airSpent, legsTo, walkerOf } from './air'
import { Director } from './director'
import type { Driver } from './driver'
import { listenGestures } from './gestures'
import { Intro, placeOf, type ShotSubject, shotsOf } from './intro'
import { LessonDriver, type LessonStep } from './lesson'
import { LocalDriver } from './localDriver'
import { keepMedals } from './medalBox'
import { heightsOf, type ShownStep } from './planMarks'
import { PlanRoutes } from './planRoutes'
import type { Progress } from './progressFile'
import type { Replay } from './replay'
import { kept, toggled } from './selection'
import { onUnsaved } from './shelf'
import { type Scene, Stage } from './stage'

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
const OCCASIONAL: Ability[] = ['tie', 'gag', 'bind', 'haul', 'take', 'loot', 'heal', 'revive', 'drown', 'refill', 'escort']

// The pointer is not worked out at each frame, since it may look for a way.
const POINTER_PERIOD = 0.1
// How long the cost asked for by a long press stays.
const PEEK_SECONDS = 4

// How fast the view goes to what a lesson shows, per second.
const GLIDE = 3

export type Cursor = 'default' | 'pointer' | 'crosshair' | 'not-allowed'

export type Notice =
  'unreachable' | 'noTarget' | 'missed' | 'gone' | 'planFull' | 'notYours' | 'saved' | 'savesFull' | 'notSaved' | 'loaded' | 'shortAir'

export interface PlanState {
  // `on` is what a step aims at, null when that is only a place.
  items: (
    | { id: number; rendezvous: true }
    | {
        id: number
        kind: SpecialistKind
        action: Command['do']
        running: boolean
        on: Target | null
        state: Step['state']
        wrong: boolean
      }
  )[]
  running: boolean
  // Carried out to its end: the players keep it or not.
  finished: boolean
  // The item the player chose, which the next step goes after.
  chosen: number | null
  // Whether the next tap gives the chosen step another target.
  retargeting: boolean
  failed: { kind: SpecialistKind; number: number } | null
  // Whether there is something to keep when starting the mission over.
  keepable: boolean
}

export interface PlayState {
  team: {
    kind: SpecialistKind
    level: number
    condition: Specialist['condition']
    health: number
    downLeft: number
    crawling: boolean
    wet: boolean
    // Whether they are swimming in open space rather than in water.
    adrift: boolean
    air: number
    // The share of their air supply left, null when there is air everywhere.
    supply: number | null
    // Whether they are in the vacuum.
    outside: boolean
    carrying: boolean
    // Whether the passers-by around hide them.
    blended: boolean
    uniform: Uniform | null
    // Whether that uniform comes with a suit.
    suited: boolean
    exposure: number
    waiting: boolean
    planned: Command['do'] | null
    mine: boolean
  }[]
  // The lead of the selection.
  selected: number
  selection: number[]
  abilities: { ability: Ability; able: boolean; left: number | null }[]
  armed: Ability | null
  // The way of tying up last chosen, kept for the game.
  tying: Ability
  // Whether the target is chosen and waits for a confirmation.
  confirming: boolean
  // Whether what the player asks is kept for the plan.
  planning: boolean
  plan: PlanState
  // Whether wards follow the selected specialist, or will by the step being prepared.
  escorting: boolean
  // Whether the selected specialist carries a body, or will by the step being prepared.
  laden: boolean
  saves: SaveOutline
  shared: boolean
  viewed: number
  levels: number
  conesShown: boolean
  sightShown: boolean
  chasing: boolean
  paused: boolean
  started: boolean
  // What the introduction is showing.
  intro: ShotSubject | null
  notice: Notice | null
  // What one of the player's specialists just looted.
  found: Loot | null
  alarm: boolean
  sealed: boolean
  objectives: { index: number; done: boolean; laid: boolean }[]
  // What the radio announces, with the seconds left.
  radio: { index: number; seconds: number }[]
  outcome: Outcome
  // How a recorded game is being watched.
  replay: { pace: number; over: Driver['over']; progress: number } | null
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
  // Set when the game is a recorded one to be watched.
  private director: Director | null
  private intro: Intro | null = null
  // For those who asked for less motion.
  private still = false
  // Takes the taps on the map in place of the game, to close a panel.
  onTapAside: (() => void) | null = null
  private closedByTap = false
  private readonly listeners = new Set<() => void>()
  private stage: Stage | null = null
  private soundscape: Soundscape | null = null
  // The last order of a lesson that was answered.
  private answered = -1
  private selection = [0]
  private viewed = 0
  private followed = 0
  private hovered: Point | null = null
  private cursor: { shape: Cursor; at: number } = { shape: 'default', at: -Infinity }
  private conesShown = true
  private sightShown = false
  private chasing = false
  // The only guard whose cone is shown, after a long press on them.
  private watched: number | null = null
  private armed: Ability | null = null
  private tying: Ability = 'tie'
  private pending: Use | null = null
  private planning = false
  private chosen: number | null = null
  private retargeting = false
  // The step the last tap prepared, which a second one makes a run.
  private lastTapped: number[] = []
  private readonly routes = new PlanRoutes()
  // The spot a long press asks the cost of.
  private peeked: { at: Spot; until: number } | null = null
  private air: { at: number; goal: AirCost | null; peek: Scene['peek'] } = { at: -Infinity, goal: null, peek: null }
  private paused: boolean
  private pace = 1
  private started: boolean
  private notice: { text: Notice; until: number } | null = null
  private clock = 0
  private state: PlayState

  // A draft leaves no medal and counts in no statistics.
  private readonly published: boolean

  constructor(
    readonly json: MissionJson,
    driver?: Driver,
    introduced = false,
  ) {
    this.published = !!missionById(json.id)
    this.mission = compile(json)
    this.driver = driver ?? new LocalDriver(this.mission)
    this.guide = this.driver instanceof LessonDriver ? this.driver : null
    this.director = this.driver.replayed ? new Director() : null
    const running = this.driver.shared || !!this.guide || !!this.driver.replayed
    this.paused = !running
    this.started = running || this.world.time > 0
    const own = this.world.specialists.findIndex(({ kind }) => this.driver.owns(kind))
    this.selection = [Math.max(0, own)]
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

  exportGame(): Progress | null {
    return this.driver.exportGame?.() ?? null
  }

  get record(): Replay | null {
    return this.driver.record ?? null
  }

  setPace(pace: number): void {
    this.pace = pace
    this.refresh()
  }

  // Skips to a point of a recorded game, without the sounds of what is skipped.
  seek(progress: number): void {
    if (!this.driver.seek) return
    this.driver.seek(progress)
    this.director = new Director()
    if (this.soundscape) {
      this.soundscape.dispose()
      this.soundscape = new Soundscape(this.mission)
    }
    this.refresh()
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
    stage.setChase(this.chasing, this.current.facing)
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (this.intro) this.intro.still = this.still
    const release = listenGestures(canvas, {
      tap: (at, touch, double, adding) => this.tap(at, touch ? 'touch' : 'mouse', double, adding),
      hold: (at) => this.hold(at),
      hover: (at) => {
        this.hovered = at
        this.cursor.at = -Infinity
      },
      drag: (dx, dy) => {
        this.director?.yield()
        stage.pan(dx, dy)
      },
      zoom: (factor, at) => {
        this.director?.yield()
        stage.zoom(factor, at)
      },
      rotate: (quarters) => stage.rotate(quarters),
    })
    const hide = () => {
      if (!document.hidden) return
      this.pause()
      this.keep()
    }
    document.addEventListener('visibilitychange', hide)
    // A page hidden beforehand gets no visibility change when it is reloaded.
    const unload = () => this.keep()
    addEventListener('pagehide', unload)
    // The database tells late that a save did not reach it.
    const unwatch = onUnsaved(() => {
      this.say('notSaved')
      this.refresh()
    })
    let last = performance.now()
    let request = 0
    const draw = (now: number) => {
      // The first frame may be dated from before the stage was built.
      this.frame(stage, Math.max(0, Math.min(LONGEST_FRAME, (now - last) / 1000)))
      last = now
      canvas.style.cursor = this.pointerShape()
      request = requestAnimationFrame(draw)
    }
    request = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(request)
      document.removeEventListener('visibilitychange', hide)
      removeEventListener('pagehide', unload)
      this.keep()
      unwatch()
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
    if (!this.started && this.published) countStarted(this.json)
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
    this.director?.yield()
    if (index === this.selected && !this.grouped) this.stage?.centreOn(this.current)
    this.selection = [index]
    this.chosen = null
    this.disarm()
    this.follow()
    if (!this.paused && this.current.condition === 'up' && this.driver.owns(this.current.kind)) this.reply('select')
    this.refresh()
  }

  // Adds a specialist to the selection, or takes them out of it.
  toggle(index: number): void {
    if (!this.isFit(index)) return
    this.selection = kept(toggled(this.selection, index), (each) => this.isFit(each))
    this.regroup()
  }

  selectAll(): void {
    const everyone = this.world.specialists.map((_, index) => index)
    this.selection = kept([...new Set([...this.selection, ...everyone])], (each) => this.isFit(each))
    this.regroup()
  }

  // Brings the selection back to its lead; returns whether there was anyone else.
  narrow(): boolean {
    if (!this.grouped) return false
    this.select(this.selected)
    return true
  }

  viewLevel(level: number): void {
    this.director?.yield()
    this.viewed = Math.max(0, Math.min(this.mission.levels.length - 1, level))
    this.refresh()
  }

  toggleCrawl(): void {
    const { specialists } = this.world
    const standing = this.selection.filter((index) => !specialists[index]!.crawling)
    // Those of a group all end up the same way; a plan only knows of switching.
    this.performAll({ do: 'crawl' }, this.planning || !standing.length ? this.selection : standing)
    this.refresh()
  }

  togglePlanning(): void {
    this.planning = !this.planning
    if (this.planning) this.driver.request({ do: 'keep' })
    this.chosen = null
    this.disarm()
    this.refresh()
  }

  launch(): void {
    this.driver.request({ do: 'launch' })
    this.planning = false
    this.chosen = null
    this.disarm()
    this.refresh()
  }

  keepPlan(): void {
    this.driver.request({ do: 'keep' })
    this.refresh()
  }

  discardPlan(): void {
    this.driver.request({ do: 'discard' })
    this.refresh()
  }

  stopPlan(): void {
    this.driver.request({ do: 'stop' })
    this.refresh()
  }

  // Selects a step or a rendezvous of the plan and shows where it takes place; null to go on from the end.
  chooseItem(id: number | null): void {
    this.disarm()
    // Changing a finished plan is keeping it.
    this.driver.request({ do: 'keep' })
    this.planning = true
    this.chosen = id === this.chosen ? null : id
    const planned = this.routes.stepsOf(this.world).find(({ step }) => step.id === this.chosen)
    if (planned) {
      this.selection = [this.world.specialists.findIndex(({ kind }) => kind === planned.step.kind)]
      this.viewed = planned.at.level
      this.stage?.centreOn(planned.at)
    }
    this.refresh()
  }

  // The next step goes at the end of what a specialist has to do.
  extendPlan(index: number): void {
    this.select(index)
    if (this.driver.replayed) return
    this.planning = true
    this.refresh()
  }

  retarget(): void {
    const step = this.chosenStep
    if (!step || step.command.do === 'crawl' || step.command.do === 'drop' || step.command.do === 'wait') return
    this.disarm()
    this.retargeting = true
    if ('target' in step.command) this.armed = step.command.do
    this.refresh()
  }

  // Removes the step or the rendezvous the player chose.
  forget(): void {
    if (this.chosen === null) return
    const step = this.chosenStep
    this.driver.request(step ? { do: 'forget', kind: step.kind, step: step.id } : { do: 'unmeet', rendezvous: this.chosen })
    this.disarm()
    this.refresh()
  }

  forgetPlan(): void {
    this.driver.request({ do: 'forgetAll' })
    this.disarm()
    this.refresh()
  }

  addRendezvous(): void {
    this.driver.request({ do: 'meet', after: this.chosen })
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

  toggleChase(): void {
    this.chasing = !this.chasing
    this.stage?.setChase(this.chasing, this.current.facing)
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
    if (this.paused || this.grouped || !this.driver.owns(this.current.kind) || !this.canUse(ability)) return
    if (this.armed === ability) {
      this.disarm()
      return this.refresh()
    }
    this.disarm()
    const candidates = this.candidatesFor(ability)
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

  chooseTying(way: Ability): void {
    this.tying = way
    if (this.armed !== way) this.use(way)
    this.refresh()
  }

  // For abilities that share a key: the one with the closest target, then the others each time it is pressed again.
  useClosest(abilities: [Ability, ...Ability[]]): void {
    const gapOf = (ability: Ability) => Math.min(...this.candidatesFor(ability).map((target) => distance(target, this.standing)))
    const usable = [...abilities]
      .sort((a, b) => Number(b === this.tying) - Number(a === this.tying))
      .filter((ability) => this.canUse(ability))
      .map((ability) => ({ ability, gap: gapOf(ability) }))
      .filter(({ gap }) => Number.isFinite(gap))
      // An item in reach is taken before a station is used.
      .map(({ ability, gap }) => ({ ability, gap: ability === 'take' && gap <= ABILITIES.take.reach ? -1 : gap }))
      .sort((a, b) => a.gap - b.gap)
      .map(({ ability }) => ability)
    const armed = abilities.find((ability) => ability === this.armed)
    const next = usable[armed ? usable.indexOf(armed) + 1 : 0]
    this.use(next ?? armed ?? abilities[0])
  }

  // In a lesson, goes straight to the next order.
  skip(): void {
    if (this.paused) this.resume()
    this.guide?.skip()
  }

  holdWards(): void {
    if (this.paused || !this.driver.owns(this.current.kind)) return
    this.perform({ do: 'wait' })
    this.refresh()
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

  private get selected(): number {
    return this.selection[0]!
  }

  private get grouped(): boolean {
    return this.selection.length > 1
  }

  private isFit(index: number): boolean {
    const who = this.world.specialists[index]
    return !!who && who.condition === 'up' && this.driver.owns(who.kind)
  }

  private regroup(): void {
    this.chosen = null
    this.disarm()
    this.follow()
    this.refresh()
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
    this.retargeting = false
  }

  private say(text: Notice): void {
    this.notice = { text, until: this.clock + NOTICE_SECONDS }
  }

  // Asks for it now, or keeps it for the plan.
  private perform(command: Command): boolean {
    const { kind } = this.current
    this.lastTapped = []
    const accepted = this.ask(kind, command)
    if (this.driver.owns(kind)) this.reply(accepted ? 'accept' : 'refuse')
    return accepted
  }

  // Only the lead answers for the group. Returns whether all of them accepted.
  private performAll(command: Command, indexes: number[], commandOf: (rank: number) => Command = () => command): boolean {
    this.lastTapped = []
    const answers = indexes.map((index, rank) => this.ask(this.world.specialists[index]!.kind, commandOf(rank)))
    const { kind } = this.current
    if (this.driver.owns(kind)) this.reply(answers.includes(true) ? 'accept' : 'refuse')
    return !answers.includes(false)
  }

  private ask(kind: SpecialistKind, command: Command): boolean {
    return this.planning ? this.plan(kind, command) : this.driver.request({ do: 'order', kind, command })
  }

  private plan(kind: SpecialistKind, command: Command): boolean {
    const step = this.chosenStep
    if (this.retargeting && step) {
      this.lastTapped = [step.id]
      return this.driver.request({ do: 'retarget', kind: step.kind, step: step.id, command })
    }
    const id = this.world.plan.nextId
    if (!this.driver.request({ do: 'prepare', kind, command, after: this.chosen })) return false
    this.lastTapped.push(id)
    // What comes next goes after this one.
    if (this.chosen !== null) this.chosen = id
    return true
  }

  // Makes a run of the walks prepared by the first tap.
  private hasten(): void {
    for (const step of stepsOf(this.world.plan).filter(({ id }) => this.lastTapped.includes(id))) {
      if (step.command.do !== 'walk') continue
      this.driver.request({ do: 'retarget', kind: step.kind, step: step.id, command: { ...step.command, running: true } })
    }
  }

  private get chosenStep(): Step | undefined {
    return stepsOf(this.world.plan).find(({ id }) => id === this.chosen)
  }

  // Where the selected specialist acts from: where the plan takes them, while preparing it.
  private get standing(): Spot {
    return this.planning ? this.routes.standingAfter(this.world, this.current.kind, this.chosen) : this.current
  }

  private canUse(ability: Ability): boolean {
    const { kind } = this.current
    if (!this.planning) return this.world.can(kind, ability)
    return this.retargeting || this.world.canPlan(kind, ability, this.chosen)
  }

  private candidatesFor(ability: Ability): Candidate[] {
    return this.planning ? this.world.prospectsFor(ability) : this.world.targetsFor(this.current.kind, ability)
  }

  // A station never runs out, so its button waits for one to be in reach, except while planning.
  private isOffered(ability: Ability): boolean {
    const candidates = this.candidatesFor(ability)
    if (ability !== 'refill' || this.planning) return candidates.length > 0
    const { mission } = this.world
    return candidates.some((at) => near(this.standing, at, ABILITIES.refill.reach) && sameSide(mission, this.standing, at))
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

  private tap(at: Point, pointer: 'touch' | 'mouse', double: boolean, adding = false): void {
    // The second tap of a double one must not make someone run.
    const isEcho = double && this.closedByTap
    this.closedByTap = !!this.onTapAside
    if (this.onTapAside) return this.onTapAside()
    if (isEcho) return
    if (!this.takesOrders) return
    if (this.armed !== null) return this.aim(at, AIM_REACH[pointer])
    if (adding) {
      const added = this.mateAt(at, SELECT_REACH[pointer], true)
      return added && this.toggle(added.id)
    }
    const marked = this.planning && !double && !this.retargeting && this.stepAt(at, SELECT_REACH[pointer])
    if (marked) return this.chooseItem(marked.id)
    const mate = this.mateAt(at, SELECT_REACH[pointer])
    if (mate && !double && !this.retargeting) return this.select(mate.id)
    const ward = !double && !this.retargeting && this.wardAt(at, SELECT_REACH[pointer])
    if (ward) {
      this.choose({ do: 'escort', target: ward.target })
      return this.refresh()
    }
    const spot = this.stage!.spotAt(at, this.viewed)
    if (!spot || this.current.condition !== 'up') return
    if (!this.driver.owns(this.current.kind)) {
      this.say('notYours')
      return this.refresh()
    }
    if (this.planning && double) {
      this.hasten()
      return this.refresh()
    }
    this.peeked = null
    const to = this.throughLink(spot)
    // Asked before the order, which moves where a plan has got to.
    const short = this.isShortOfAir(to, double)
    this.air.at = -Infinity
    if (!this.walk(to, double)) this.say(this.isPlanFull() ? 'planFull' : 'unreachable')
    else if (short) this.say('shortAir')
    else this.notice = null
    this.disarm()
    this.refresh()
  }

  private walk(to: Spot, running: boolean): boolean {
    if (!this.grouped) return this.perform({ do: 'walk', to, running })
    const spots = spreadAround(this.mission, to, this.selection.length)
    return this.performAll({ do: 'walk', to, running }, this.selection, (rank) => ({ do: 'walk', to: spots[rank]!, running }))
  }

  private isPlanFull(): boolean {
    if (!this.planning || this.retargeting) return false
    return this.selection.some((index) => !this.world.canPlan(this.world.specialists[index]!.kind, 'walk', null))
  }

  private aim(at: Point, reach: number): void {
    const ability = this.armed!
    if (this.isAimedAtGround(ability)) {
      const spot = this.stage?.spotAt(at, this.viewed)
      if (spot) this.choose({ do: ability, target: { at: spot } })
    } else {
      const chosen = this.targetAt(at, ability, reach)
      if (chosen) this.choose({ do: ability, target: chosen.target })
      // Tapping beside closes the menu around a target.
      else if (this.pending) this.disarm()
      else this.say('missed')
    }
    this.refresh()
  }

  private get takesOrders(): boolean {
    return !this.guide && !this.driver.replayed && !this.paused && this.world.outcome === 'playing' && !!this.stage
  }

  // The lead counts only to leave a group, or to be taken out of it.
  private mateAt(at: Point, reach: number, leadToo = this.grouped): { id: number } | undefined {
    const mates = this.world.specialists
      .map((body, id) => ({ id, body }))
      .filter(({ id, body }) => (leadToo || id !== this.selected) && body.level <= this.viewed)
    return this.closest(at, mates, Math.min(reach, REACH_IN_CELLS / this.stage!.unitsPerPixel))
  }

  // A tap on a ward takes their group in charge.
  private wardAt(at: Point, reach: number): Candidate | undefined {
    if (this.grouped || !this.driver.owns(this.current.kind) || !this.canUse('escort')) return
    return this.targetAt(at, 'escort', reach)
  }

  private targetAt(at: Point, ability: Ability, reach: number): Candidate | undefined {
    const targets = this.candidatesFor(ability).map((body) => ({ body }))
    return this.closest(at, targets, reach)?.body
  }

  private pointerShape(): Cursor {
    if (this.clock - this.cursor.at >= POINTER_PERIOD) {
      this.cursor = { shape: this.hovered ? this.shapeAt(this.hovered) : 'default', at: this.clock }
    }
    return this.cursor.shape
  }

  // What a click there would do, in the order `tap` decides it.
  private shapeAt(at: Point): Cursor {
    if (this.onTapAside || !this.takesOrders) return 'default'
    if (this.armed !== null) return this.aimShape(at, this.armed)
    if (this.planning && !this.retargeting && this.stepAt(at, SELECT_REACH.mouse)) return 'pointer'
    if (!this.retargeting && (this.mateAt(at, SELECT_REACH.mouse) || this.wardAt(at, SELECT_REACH.mouse))) return 'pointer'
    return this.canWalkAt(at) ? 'default' : 'not-allowed'
  }

  private aimShape(at: Point, ability: Ability): Cursor {
    if (this.isAimedAtGround(ability)) {
      const spot = this.stage!.spotAt(at, this.viewed)
      return spot && isProspect(this.world, { do: ability, target: { at: spot } }) ? 'crosshair' : 'not-allowed'
    }
    if (this.targetAt(at, ability, AIM_REACH.mouse)) return 'pointer'
    // Clicking beside closes the menu around a target.
    return this.pending ? 'default' : 'not-allowed'
  }

  private canWalkAt(at: Point): boolean {
    const spot = this.stage!.spotAt(at, this.viewed)
    const { kind, condition } = this.current
    if (!spot || condition !== 'up' || !this.driver.owns(kind)) return false
    const to = this.throughLink(spot)
    if (!this.planning) return this.world.canWalkTo(kind, to)
    const room = this.retargeting || this.world.canPlan(kind, 'walk', this.chosen)
    return room && this.world.canPlanWalkTo(kind, to)
  }

  // A long press on a guard shows their cone alone; elsewhere, the air a walk there would cost.
  private hold(at: Point): void {
    this.peeked = null
    if (this.watch(at) || !this.mission.airRooms || this.armed !== null || !this.takesOrders) return
    const spot = this.walkSpotAt(at)
    if (!spot) return
    this.peeked = { at: spot, until: this.clock + PEEK_SECONDS }
    this.air.at = -Infinity
  }

  // Returns whether there was a guard there.
  private watch(at: Point): boolean {
    if (!this.stage) return false
    const guards = this.world.guards
      .filter(({ id, condition }) => condition === 'up' && this.world.sightings.get(id)?.visible)
      .map((body) => ({ id: body.id, body }))
    const guard = this.closest(at, guards, AIM_REACH.touch)
    this.watched = !guard || guard.id === this.watched ? null : guard.id
    return !!guard
  }

  private walkSpotAt(at: Point): Spot | null {
    if (!this.canWalkAt(at)) return null
    const spot = this.stage!.spotAt(at, this.viewed)
    return spot && this.throughLink(spot)
  }

  // Looked for now and then, as for the pointer, and only in a mission with a vacuum.
  private breathing(): { goal: AirCost | null; peek: Scene['peek'] } {
    if (!this.mission.airRooms || this.clock - this.air.at < POINTER_PERIOD) return this.air
    this.air = { at: this.clock, goal: this.goalAir(), peek: this.peekAir() }
    return this.air
  }

  // What is left of the way under way, found again as guests are only told where it ends.
  private goalAir(): AirCost | null {
    const who = this.current
    const last = who.legs.at(-1)
    if (!last || who.condition !== 'up') return null
    const [first] = who.legs
    const from = who.climbed > 0 && first!.link ? first!.to : who
    const legs = legsTo(this.world.mission, who, from, last.to)
    return airCostOf(this.world.mission, airSpent(this.world.mission, from, legs, who), who.supply)
  }

  private peekAir(): Scene['peek'] {
    if (this.peeked && this.clock >= this.peeked.until) this.peeked = null
    const hovering = this.hovered && this.armed === null && this.takesOrders && !this.mateAt(this.hovered, SELECT_REACH.mouse)
    const at = this.peeked?.at ?? (hovering ? this.walkSpotAt(this.hovered!) : null)
    return at && { at, walk: this.costOfWalk(at, false), run: this.costOfWalk(at, true) }
  }

  // What a walk of the selected specialist to a spot would cost, from where they stand or will stand by then.
  private costOfWalk(to: Spot, running: boolean, who = this.current): AirCost | null {
    const { mission } = this.world
    if (!mission.airRooms) return null
    const planned = this.planning ? this.routes.airAfter(this.world, who.kind, this.chosen) : who
    const from = this.planning ? this.routes.standingAfter(this.world, who.kind, this.chosen) : who
    const walker = walkerOf({ kind: who.kind, crawling: planned.crawling, carrying: who.carrying }, running)
    return airCostOf(mission, airSpent(mission, from, legsTo(mission, who, from, to), walker), planned.supply)
  }

  private isShortOfAir(to: Spot, running: boolean): boolean {
    return this.selection.some((index) => this.costOfWalk(to, running, this.world.specialists[index]!)?.tone === 'short')
  }

  private closest<T extends { body: Spot & { z: number } }>(at: Point, among: T[], reach: number): T | undefined {
    const gapTo = ({ body }: T) => Math.min(...[0.1, 0.6, 1.1].map((height) => distance(at, this.stage!.toScreen(body, body.z + height))))
    return among
      .map((each) => ({ each, gap: gapTo(each) }))
      .filter(({ gap }) => gap <= reach)
      .sort((a, b) => a.gap - b.gap)[0]?.each
  }

  private stepAt(at: Point, reach: number): Step | undefined {
    const planned = this.routes.stepsOf(this.world)
    const heights = heightsOf(planned)
    return planned
      .map(({ step, at: place }, i) => ({ step, gap: distance(at, this.stage!.toScreen(place, heights[i]!)) }))
      .filter(({ gap }) => gap <= reach)
      .sort((a, b) => a.gap - b.gap)[0]?.step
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
    return end.level === spot.level && spot.level === this.standing.level && distance(end, spot) <= LINK_REACH
  }

  private frame(stage: Stage, seconds: number): void {
    this.clock += seconds
    const slowed = this.armed !== null && !this.driver.shared && !this.guide
    // Alone, a plan is prepared at leisure.
    const still = this.paused || (this.planning && !this.driver.shared)
    const t = this.driver.advance(still ? 0 : seconds * (slowed ? AIM_PACE : this.pace))
    if (this.guide && !this.paused) this.present(this.guide, stage, seconds)
    this.selection = kept(this.selection, (index) => this.isFit(index))
    if (this.current.level !== this.followed) this.follow()
    if (this.director && !this.paused && !this.driver.over) this.direct(this.director, stage, seconds)
    if (this.intro) this.introduce(this.intro, stage, seconds)
    if (this.armed !== null && !this.guide && !this.canUse(this.armed)) this.disarm()
    if (!this.world.guards.some(({ id, condition }) => id === this.watched && condition === 'up')) this.watched = null
    this.refresh()

    const { world } = this
    const { before } = this.driver
    const guards = world.guards.map((guard) => blend(before.guards.get(guard.id), guard, t))
    stage.render(
      {
        world,
        specialists: world.specialists.map((who, i) => blend(before.specialists[i], who, t)),
        passers: passersAt(world.mission, world.time - (1 - t) * TICK_SECONDS),
        strollers: strollersAt(world.mission, world.time - (1 - t) * TICK_SECONDS),
        guards,
        wards: world.wards.map((ward) => blend(before.wards.get(ward.id), ward, t)),
        vehicles: world.vehicles.map((vehicle, i) => blend(before.vehicles[i], vehicle, t)),
        coned: guards.filter((guard) => this.hasCone(guard)),
        targets: this.targets(),
        planned: this.planned(),
        range:
          this.armed !== null && ABILITIES[this.armed].far && Number.isFinite(ABILITIES[this.armed].reach)
            ? { reach: ABILITIES[this.armed].reach, from: this.standing }
            : null,
        selection: this.selection,
        goalAir: this.breathing().goal,
        peek: this.breathing().peek,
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

  // Keeps whoever is in action in view, or the guard who sees them.
  private direct(director: Director, stage: Stage, seconds: number): void {
    const shot = director.direct(this.world, this.driver.ordered ?? new Map(), seconds, this.pace)
    if (!shot) return
    this.selection = kept(shot.cast, (index) => this.isFit(index))
    this.followed = this.current.level
    this.viewed = shot.level
    stage.approach(shot, this.still ? 1 : 1 - Math.exp(-seconds * GLIDE * this.pace))
  }

  // Shows an order as if the player were about to give it, and keeps who gets it in view.
  private present({ steps, index, reading }: LessonDriver, stage: Stage, seconds: number): void {
    const step = steps[index]
    if (!step) return
    this.selection = [this.world.specialists.findIndex(({ kind }) => kind === step.who)]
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
    return this.candidatesFor(this.armed).filter(({ target }) => !this.pending || JSON.stringify(target) === chosen)
  }

  private planned(): ShownStep[] {
    if (!this.world.plan.items.length) return []
    const wrong = new Set(this.state.plan.items.flatMap((item) => ('wrong' in item && item.wrong ? [item.id] : [])))
    return this.routes.stepsOf(this.world).map((planned) => ({
      ...planned,
      mine: this.selection.some((index) => this.world.specialists[index]!.kind === planned.step.kind),
      chosen: planned.step.id === this.chosen,
      wrong: wrong.has(planned.step.id),
    }))
  }

  private highOf({ level, x, y }: Spot): Point & { z: number } {
    return { x, y, z: heightOf(level) }
  }

  private hasCone({ id, condition, hacked, blind }: Guard): boolean {
    // A hacked or blinded machine is no danger, nor is a dog after a steak.
    if (this.world.steaks.some(({ dog }) => dog === id)) return false
    if (condition !== 'up' || hacked || blind > 0 || !this.world.sightings.get(id)?.visible) return false
    return this.watched === null ? this.conesShown : id === this.watched
  }

  private describe(): PlayState {
    const { world } = this
    const { specialists, outcome, played, alerts, alarms, alarmLeft, sealed, killed, stunned, saves } = world
    const { kind: own, supplies } = this.current
    return {
      team: specialists.map((who) => {
        const { kind, level, condition, health, downLeft, crawling, wet, air, carrying, uniform, suitlessUniform, exposure, waiting } = who
        return {
          kind,
          level,
          condition,
          health,
          downLeft: Math.ceil(downLeft),
          crawling,
          wet,
          adrift: wet && isInSpace(world.mission, who),
          air: Math.round(air * 10) / 10,
          // Rounded up, so that none left is only said when there is none.
          supply: world.mission.airRooms ? Math.ceil((who.supply / world.mission.airSupply) * 100 - 1e-6) / 100 : null,
          outside: isInVacuum(world.mission, who),
          carrying: carrying !== null,
          blended: isBlended(world.mission, who, world.time),
          uniform,
          suited: !!uniform && !suitlessUniform,
          waiting,
          exposure: Math.round(exposure * 10) / 10,
          planned: stepsOf(world.plan, kind).find(isAhead)?.command.do ?? null,
          mine: this.driver.owns(kind),
        }
      }),
      selected: this.selected,
      selection: this.selection,
      abilities: (this.grouped ? [] : abilitiesOf(own, this.mission.era))
        .filter((ability) => !OCCASIONAL.includes(ability) || this.isOffered(ability))
        .map((ability) => {
          const { supply } = ABILITIES[ability]
          return { ability, able: this.driver.owns(own) && this.canUse(ability), left: supply ? supplies[supply] : null }
        }),
      armed: this.armed,
      tying: this.tying,
      confirming: this.pending !== null && !!ABILITIES[this.pending.do].confirm,
      planning: this.planning,
      plan: this.describePlan(),
      escorting: !this.grouped && (this.planning ? world.canPlan(own, 'wait', this.chosen) : isLedBy(world, own)),
      laden: !this.grouped && (this.planning ? world.isLadenAfter(own, this.chosen) : this.current.carrying !== null),
      saves: this.driver.saves,
      shared: this.driver.shared,
      viewed: this.viewed,
      levels: this.mission.levels.length,
      conesShown: this.conesShown,
      sightShown: this.sightShown,
      chasing: this.chasing,
      paused: this.paused,
      started: this.started,
      intro: this.intro?.shot.subject ?? null,
      found: world.finds.findLast(({ by }) => this.driver.owns(by)) ?? null,
      notice: this.notice && this.clock < this.notice.until ? this.notice.text : null,
      alarm: alarmLeft > 0,
      sealed,
      objectives: world.mission.objectives.flatMap((_, index) =>
        world.isShown(index)
          ? [{ index, done: world.isDone(index), laid: !world.isDone(index) && world.charges.some((charge) => charge.objective === index) }]
          : [],
      ),
      radio: announcedBy(world),
      outcome,
      replay: this.driver.replayed
        ? // Rounded, so as not to redraw the controls on every step.
          { pace: this.pace, over: this.driver.over ?? null, progress: Math.round((this.driver.progress ?? 0) * 500) / 500 }
        : null,
      lesson: this.guide && this.describeLesson(this.guide),
      summary:
        outcome === 'playing'
          ? null
          : { seconds: Math.round(played), alerts, alarms, killed, stunned, saves, medals: medalsOf(world, this.json.par) },
    }
  }

  private describePlan(): PlanState {
    const { plan } = this.world
    const hopeless = this.planning
      ? [...this.world.hopeless, ...this.routes.stepsOf(this.world).flatMap(({ step, cutOff }) => (cutOff ? [step.id] : []))]
      : []
    const failed = stepsOf(plan).find(({ id }) => id === plan.failed)
    return {
      items: plan.items.map((item) => {
        if (!isStep(item)) return item
        const { id, kind, command, state } = item
        const on = 'target' in command && !('at' in command.target) ? command.target : null
        const running = command.do === 'walk' && command.running
        return { id, kind, action: command.do, running, on, state, wrong: id === plan.failed || hopeless.includes(id) }
      }),
      running: plan.running,
      finished: isFinished(plan),
      keepable: this.world.wholePlan.length > 0,
      chosen: this.chosen,
      retargeting: this.retargeting,
      failed: failed ? { kind: failed.kind, number: stepsOf(plan, failed.kind).indexOf(failed) + 1 } : null,
    }
  }

  private describeLesson({ steps, index, reading, hurried }: LessonDriver): PlayState['lesson'] {
    const crawling = this.current.crawling
    return { step: steps[index] ?? null, number: index + 1, count: steps.length, reading, hurried, crawling }
  }

  private refresh(): void {
    // Someone else, or the plan itself, may have removed it.
    if (!this.world.plan.items.some(({ id }) => id === this.chosen)) this.chosen = null
    if (this.retargeting && this.chosenStep?.state !== 'ready') this.disarm()
    const next = this.describe()
    if (JSON.stringify(next) === JSON.stringify(this.state)) return
    if (this.published && !this.guide && !this.driver.replayed && next.outcome === 'won' && this.state.outcome !== 'won') {
      keepMedals(this.mission.id, next.summary!.medals)
      // The host counts a shared game, once for all its players.
      if (!this.driver.shared) countWon(this.json)
    }
    this.state = next
    for (const listener of this.listeners) listener()
  }
}
