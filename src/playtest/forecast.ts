import { angleGap, radians } from '../shared/geometry/angle'
import { distance, insidePolygon } from '../shared/geometry/polygon'
import { lerp } from '../shared/geometry/segment'
import { LEVEL_HEIGHT, type Link, type Mission, NODE_STEP } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import { canSee } from '../shared/space/sight'
import { heightOf } from '../shared/world/body'
import { coneOf, type Guard, guardEye } from '../shared/world/guard'
import { CHEST, NOISE, OFFICER_EXPOSES, TICK_SECONDS } from '../shared/world/rules'
import type { Uniform } from '../shared/world/specialist'
import { World } from '../shared/world/world'

export const FRAME = 0.25
export const HORIZON = 120
const TICKS = Math.round(FRAME / TICK_SECONDS)
// What a careful player leaves between them and a cone.
const SPARE = { cells: 0.5, steps: 0.4, angle: radians(6) }

type Watcher = Pick<Guard, 'id' | 'kind' | 'level' | 'x' | 'y' | 'z' | 'facing' | 'condition' | 'state' | 'machine' | 'ride'>

// One position a guard holds or passes through, and all the frames in which they do.
interface Pose {
  guard: Watcher
  ahead: { x: number; y: number }
  frames: number[]
  cone: { near: number; far: number; cosine: number }
  // Whether they see the spots around, by spot and posture.
  sight: Map<number, boolean>
}

export interface Look {
  crawling: boolean
  uniform: Uniform | null
}

export interface Interval {
  from: number
  // Infinite when it lasts beyond the forecast.
  to: number
}

export interface SafeInterval extends Interval {
  // Never 0, and unique in a forecast.
  id: number
}

const shared = (some: Interval[], others: Interval[]): Interval[] =>
  some
    .flatMap((a) => others.map((b) => ({ from: Math.max(a.from, b.from), to: Math.min(a.to, b.to) })))
    .filter(({ from, to }) => from <= to)

const widened = (guard: Watcher): Pose['cone'] => {
  const { near, far, degrees } = coneOf(guard)
  return { near, far, cosine: Math.cos(radians(degrees) / 2 + SPARE.angle) }
}
const EYE_GRID = 8
// A click lands beside a spot, where a corner may no longer hide anyone.
const AROUND = [[0, 0], [-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] // biome-ignore format: offsets

// What is seen from each place does not change during a mission: fences never hide anything.
const sightsIn = new WeakMap<Mission, Map<string, Pose['sight']>>()

// Where guards will be if nobody disturbs them, which a player learns by watching them for a while.
export class Forecast {
  private readonly mission: Mission
  private readonly frames: Watcher[][] = []
  private readonly poses: Pose[]
  private readonly start: number
  private readonly charges: number[]
  private readonly unlocked: number
  private readonly known = new Map<number, SafeInterval[]>()
  private intervals = 0

  constructor(
    original: Mission,
    world: World,
    // In seconds, before and after a guard looks.
    private readonly caution: number,
  ) {
    const copy = World.restore(original, world.save())
    // A cut fence hid nothing, a door did.
    this.mission = world.unlocked.length ? world.mission : original
    this.unlocked = world.unlocked.length
    // Only someone talking to a guard changes what the guards do.
    const speakers = copy.specialists.filter(({ order }) => order?.do === 'talk')
    copy.specialists.splice(0, copy.specialists.length, ...speakers)
    this.start = world.time
    this.charges = world.charges.flatMap(({ objective }) => objective ?? [])
    for (let i = 0; i <= HORIZON / FRAME; i++) {
      this.frames.push(copy.guards.map(({ id, kind, level, x, y, z, facing, condition, state, machine, ride }) => ({ id, kind, level, x, y, z, facing, condition, state, machine, ride: ride && { ...ride } }))) // biome-ignore format: a copy
      for (let k = 0; k < TICKS; k++) copy.step(TICK_SECONDS)
    }
    this.poses = this.posesOf()
  }

  holds(world: World): boolean {
    const index = Math.round((world.time - this.start) / FRAME)
    const frame = this.frames[index]
    if (
      !frame ||
      index > this.frames.length / 2 ||
      frame.length !== world.guards.length ||
      this.unlocked !== world.unlocked.length ||
      world.charges.some(({ objective }) => objective !== undefined && !this.charges.includes(objective))
    )
      return false
    return world.guards.every((guard, i) => {
      const { condition, state, facing, ...at } = frame[i]!
      const isAsExpected = distance(guard, at) < 0.45 && Math.abs(angleGap(guard.facing, facing)) < 0.6
      return guard.carried || (guard.condition === condition && guard.state === state && (condition !== 'up' || isAsExpected))
    })
  }

  guardAt(id: number, time: number): Watcher | undefined {
    return this.frames[Math.round((time - this.start) / FRAME)]?.find((guard) => guard.id === id)
  }

  // When nobody would notice someone at the node closest to a spot. A bold player leaves no spare time.
  safeAt({ level, x, y }: Spot, { crawling, uniform }: Look, bold = false, height = heightOf(level)): SafeInterval[] {
    const [column, row] = [Math.round(x / NODE_STEP), Math.round(y / NODE_STEP)]
    const look = (crawling ? 1 : 0) + (uniform === null ? 0 : uniform === 'guard' ? 2 : 4) + (bold ? 8 : 0)
    const above = Math.round((height - heightOf(level) + LEVEL_HEIGHT) * 2)
    const key = (((above * 4 + level) * 256 + row) * 256 + column) * 16 + look
    const known = this.known.get(key)
    if (known) return known
    const safe = this.intervalsAt(
      { level, x: column * NODE_STEP, y: row * NODE_STEP, z: height },
      { crawling, uniform },
      key,
      bold ? 0 : Math.round(this.caution / FRAME),
    )
    this.known.set(key, safe)
    return safe
  }

  // When nobody would notice someone during the whole way through a link.
  safeOn({ from, to }: Link, look: Look): Interval[] {
    const [bottom, top] = [heightOf(from.level), heightOf(to.level)]
    return [0.25, 0.5, 0.75]
      .map((done): Interval[] => this.safeAt({ level: from.level, ...lerp(from, to, done) }, look, false, bottom + (top - bottom) * done))
      .reduce(shared)
  }

  isSafe(spot: Spot & { z?: number }, look: Look, time: number, bold = false): boolean {
    return this.safeAt(spot, look, bold, spot.z).some(({ from, to }) => time >= from && time <= to)
  }

  private posesOf(): Pose[] {
    const poses = new Map<string, Pose>()
    const sights = sightsIn.get(this.mission) ?? new Map<string, Pose['sight']>()
    sightsIn.set(this.mission, sights)
    this.frames.forEach((guards, frame) => {
      for (const guard of guards) {
        if (guard.condition !== 'up') continue
        const { id, z, facing } = guard
        const [x, y] = [Math.round(guard.x * EYE_GRID) / EYE_GRID, Math.round(guard.y * EYE_GRID) / EYE_GRID]
        const eye = `${x}/${y}/${z.toFixed(1)}`
        const key = `${id}/${eye}/${facing.toFixed(1)}`
        const pose = poses.get(key)
        if (pose) {
          pose.frames.push(frame)
          continue
        }
        const sight = sights.get(eye) ?? new Map<number, boolean>()
        sights.set(eye, sight)
        poses.set(key, { guard, ahead: { x: Math.cos(facing), y: Math.sin(facing) }, frames: [frame], cone: widened(guard), sight })
      }
    })
    return [...poses.values()]
  }

  // For how much of the time each guard would notice someone at a spot, by the id of the guard.
  watchersAt(spot: Spot, look: Look): Map<number, number> {
    const shares = new Map<number, number>()
    for (const { guard, frames } of this.posesNoticing({ ...spot, z: heightOf(spot.level) }, look))
      shares.set(guard.id, (shares.get(guard.id) ?? 0) + frames.length / this.frames.length)
    return shares
  }

  // `key` names the spot and the posture, to look only once from each place.
  private posesNoticing(spot: Spot & { z: number }, look: Look, key?: number): Pose[] {
    const disguised = look.uniform !== null && (look.uniform === 'officer' || !this.isRestricted(spot))
    const chest = { x: spot.x, y: spot.y, z: spot.z + (look.crawling ? CHEST.crawling : CHEST.standing) }
    return this.poses.filter(({ guard, ahead, cone, sight }) => {
      if (disguised && guard.kind !== 'officer') return false
      const reach = (disguised ? OFFICER_EXPOSES.reach : look.crawling ? cone.near : cone.far) + SPARE.cells
      const [dx, dy] = [spot.x - guard.x, spot.y - guard.y]
      const gap = dx * dx + dy * dy
      const onFoot = !guard.machine && !guard.ride?.aboard
      const heard = onFoot && !look.crawling && !disguised && Math.abs(guard.z - spot.z) < 1 && gap <= (NOISE.walk + SPARE.steps) ** 2
      if (gap > reach * reach || ((guard.machine || gap > 1) && !heard && dx * ahead.x + dy * ahead.y < cone.cosine * Math.sqrt(gap)))
        return false
      const known = key === undefined ? undefined : sight.get(key)
      if (known !== undefined) return known
      const eye = guardEye(guard as Guard)
      const seen = AROUND.some(([x, y]) => canSee(this.mission, eye, { ...chest, x: chest.x + x!, y: chest.y + y! }))
      if (key !== undefined) sight.set(key, seen)
      return seen
    })
  }

  private intervalsAt(spot: Spot & { z: number }, look: Look, key: number, spare: number): SafeInterval[] {
    const count = this.frames.length
    const watched = new Uint8Array(count)
    for (const { frames } of this.posesNoticing(spot, look, key))
      for (const frame of frames) for (let k = -spare; k <= spare; k++) watched[frame + k] = 1
    const intervals: SafeInterval[] = []
    let from: number | null = null
    for (let i = 0; i <= count; i++) {
      const clear = i < count && !watched[i]
      if (clear && from === null) from = this.start + i * FRAME
      if (clear || from === null) continue
      intervals.push({ id: ++this.intervals, from, to: i === count ? Number.POSITIVE_INFINITY : this.start + (i - 1) * FRAME })
      from = null
    }
    return intervals
  }

  private isRestricted(spot: Spot): boolean {
    return this.mission.restricted.some(({ level, points }) => level === spot.level && insidePolygon(points, spot))
  }
}
