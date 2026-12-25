import { distance, type Point } from '../shared/geometry/polygon'
import { compile, type Mission } from '../shared/mission/compile'
import type { MissionJson, SpecialistKind, Spot } from '../shared/mission/schema'
import { TICK_SECONDS } from '../shared/world/rules'
import { type Specialist, World } from '../shared/world/world'
import { listenGestures } from './gestures'
import { Stage } from './stage'

const TOUCH_REACH = 26
const MOUSE_REACH = 16
// Seen from afar, a finger covers several cells: the ground next to a teammate must stay within reach.
const REACH_IN_CELLS = 0.6
const LINK_REACH = 0.75
const LONGEST_FRAME = 0.25

export interface PlayState {
  team: { kind: SpecialistKind; crawling: boolean; level: number }[]
  selected: number
  viewed: number
  levels: number
  sightShown: boolean
  unreachable: boolean
  extracted: boolean
}

const blend = (before: Specialist, after: Specialist, t: number): Specialist => {
  const turn = Math.atan2(Math.sin(after.facing - before.facing), Math.cos(after.facing - before.facing))
  return {
    ...after,
    x: before.x + (after.x - before.x) * t,
    y: before.y + (after.y - before.y) * t,
    z: before.z + (after.z - before.z) * t,
    facing: before.facing + turn * t,
  }
}

// One player's view of a mission: what is selected and shown, on top of the world that holds the rules.
export class Play {
  readonly world: World
  private readonly mission: Mission
  private readonly listeners = new Set<() => void>()
  private stage: Stage | null = null
  private before: Specialist[]
  private selected = 0
  private viewed = 0
  private followed = 0
  private sightShown = false
  private unreachableUntil = 0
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
      tap: (at, touch, double) => this.tap(at, touch, double),
      hold: () => {},
      drag: (dx, dy) => stage.pan(dx, dy),
      zoom: (factor) => stage.zoom(factor),
      rotate: (quarters) => stage.rotate(quarters),
    })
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
      release()
      stage.dispose()
      this.stage = null
    }
  }

  // A second selection of the same specialist brings the view back on them.
  select(index: number): void {
    if (index === this.selected) this.stage?.centreOn(this.current)
    this.selected = index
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

  rotate(quarters: number): void {
    this.stage?.rotate(quarters)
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

  private copy(): Specialist[] {
    return this.world.specialists.map((who) => ({ ...who }))
  }

  private tap(at: Point, touch: boolean, double: boolean): void {
    if (this.world.extracted || !this.stage) return
    const tapped = this.specialistAt(at, touch ? TOUCH_REACH : MOUSE_REACH)
    if (tapped !== null && !double) return this.select(tapped)
    const spot = this.stage.spotAt(at, this.viewed)
    if (!spot) return
    const reached = this.world.walkTo(this.current.kind, this.throughLink(spot), double)
    this.unreachableUntil = reached ? 0 : this.clock + 2
    this.refresh()
  }

  private specialistAt(at: Point, finger: number): number | null {
    const reach = Math.min(finger, REACH_IN_CELLS / this.stage!.unitsPerPixel)
    const [closest] = this.world.specialists
      .map((who, index) => ({ index, level: who.level, gap: distance(at, this.stage!.toScreen(who, who.z + 0.6)) }))
      .filter(({ index, level, gap }) => index !== this.selected && level <= this.viewed && gap <= reach)
      .sort((a, b) => a.gap - b.gap)
    return closest?.index ?? null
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
    this.owed += seconds
    while (this.owed >= TICK_SECONDS) {
      this.before = this.copy()
      this.world.step(TICK_SECONDS)
      this.owed -= TICK_SECONDS
    }
    if (this.current.level !== this.followed) this.follow()
    this.refresh()
    const specialists = this.world.specialists.map((who, i) => blend(this.before[i]!, who, this.owed / TICK_SECONDS))
    stage.render({ specialists, selected: this.selected, viewed: this.viewed, sightShown: this.sightShown, time: this.clock }, seconds)
  }

  private describe(): PlayState {
    return {
      team: this.world.specialists.map(({ kind, crawling, level }) => ({ kind, crawling, level })),
      selected: this.selected,
      viewed: this.viewed,
      levels: this.mission.levels.length,
      sightShown: this.sightShown,
      unreachable: this.clock < this.unreachableUntil,
      extracted: this.world.extracted,
    }
  }

  private refresh(): void {
    const next = this.describe()
    if (JSON.stringify(next) === JSON.stringify(this.state)) return
    this.state = next
    for (const listener of this.listeners) listener()
  }
}
