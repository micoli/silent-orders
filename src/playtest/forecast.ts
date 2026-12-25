import { angleGap, radians } from '../shared/geometry/angle'
import { distance, insidePolygon } from '../shared/geometry/polygon'
import { type Mission, NODE_STEP } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import { canSee } from '../shared/space/sight'
import { heightOf } from '../shared/world/body'
import { type Guard, guardEye } from '../shared/world/guard'
import { CHEST, CONE, OFFICER_EXPOSES, TICK_SECONDS } from '../shared/world/rules'
import type { Uniform } from '../shared/world/specialist'
import { World } from '../shared/world/world'

export const FRAME = 0.25
const HORIZON = 120
const TICKS = Math.round(FRAME / TICK_SECONDS)
// What a careful player leaves between them and a cone.
const SPARE = { cells: 0.5, angle: radians(6) }

type Watcher = Pick<Guard, 'id' | 'kind' | 'level' | 'x' | 'y' | 'z' | 'facing' | 'condition' | 'state'>

// One position a guard holds or passes through, and all the frames in which they do.
interface Pose {
  guard: Watcher
  ahead: { x: number; y: number }
  frames: number[]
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

const CONE_COSINE = Math.cos(radians(CONE.degrees) / 2 + SPARE.angle)
const EYE_GRID = 8

// Where guards will be if nobody disturbs them, which a player learns by watching them for a while.
export class Forecast {
  private readonly frames: Watcher[][] = []
  private readonly poses: Pose[]
  private readonly start: number
  private readonly charges: number
  private readonly known = new Map<number, Interval[]>()

  constructor(
    private readonly mission: Mission,
    world: World,
    // In seconds, before and after a guard looks.
    private readonly caution: number,
  ) {
    const copy = World.restore(mission, world.save())
    // Only someone talking to a guard changes what the guards do.
    const speakers = copy.specialists.filter(({ order }) => order?.do === 'talk')
    copy.specialists.splice(0, copy.specialists.length, ...speakers)
    this.start = world.time
    this.charges = world.charges.length
    for (let i = 0; i <= HORIZON / FRAME; i++) {
      this.frames.push(copy.guards.map(({ id, kind, level, x, y, z, facing, condition, state }) => ({ id, kind, level, x, y, z, facing, condition, state }))) // biome-ignore format: a copy
      for (let k = 0; k < TICKS; k++) copy.step(TICK_SECONDS)
    }
    this.poses = this.posesOf()
  }

  holds(world: World): boolean {
    const index = Math.round((world.time - this.start) / FRAME)
    const frame = this.frames[index]
    if (!frame || index > this.frames.length / 2 || frame.length !== world.guards.length || world.charges.length > this.charges)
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

  // When nobody would notice someone standing at the node closest to a spot.
  safeAt({ level, x, y }: Spot, { crawling, uniform }: Look): Interval[] {
    const [column, row] = [Math.round(x / NODE_STEP), Math.round(y / NODE_STEP)]
    const look = (crawling ? 1 : 0) + (uniform === null ? 0 : uniform === 'guard' ? 2 : 4)
    const key = ((level * 256 + row) * 256 + column) * 8 + look
    const known = this.known.get(key)
    if (known) return known
    const safe = this.intervalsAt({ level, x: column * NODE_STEP, y: row * NODE_STEP }, { crawling, uniform }, key)
    this.known.set(key, safe)
    return safe
  }

  isSafe(spot: Spot, look: Look, time: number): boolean {
    return this.safeAt(spot, look).some(({ from, to }) => time >= from && time <= to)
  }

  private posesOf(): Pose[] {
    const poses = new Map<string, Pose>()
    const sights = new Map<string, Pose['sight']>()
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
        poses.set(key, { guard, ahead: { x: Math.cos(facing), y: Math.sin(facing) }, frames: [frame], sight })
      }
    })
    return [...poses.values()]
  }

  private intervalsAt(spot: Spot, look: Look, key: number): Interval[] {
    const count = this.frames.length
    const spare = Math.round(this.caution / FRAME)
    const watched = new Uint8Array(count)
    const disguised = look.uniform !== null && (look.uniform === 'officer' || !this.isRestricted(spot))
    const reach = (disguised ? OFFICER_EXPOSES.reach : look.crawling ? CONE.near : CONE.far) + SPARE.cells
    const chest = { x: spot.x, y: spot.y, z: heightOf(spot.level) + (look.crawling ? CHEST.crawling : CHEST.standing) }
    for (const { guard, ahead, frames, sight } of this.poses) {
      if (disguised && guard.kind !== 'officer') continue
      const [dx, dy] = [spot.x - guard.x, spot.y - guard.y]
      const gap = dx * dx + dy * dy
      if (gap > reach * reach || (gap > 1 && dx * ahead.x + dy * ahead.y < CONE_COSINE * Math.sqrt(gap))) continue
      let seen = sight.get(key)
      if (seen === undefined) {
        seen = canSee(this.mission, guardEye(guard as Guard), chest)
        sight.set(key, seen)
      }
      if (!seen) continue
      for (const frame of frames) for (let k = -spare; k <= spare; k++) watched[frame + k] = 1
    }
    const intervals: Interval[] = []
    let from: number | null = null
    for (let i = 0; i <= count; i++) {
      const clear = i < count && !watched[i]
      if (clear && from === null) from = this.start + i * FRAME
      if (clear || from === null) continue
      intervals.push({ from, to: i === count ? Number.POSITIVE_INFINITY : this.start + (i - 1) * FRAME })
      from = null
    }
    return intervals
  }

  private isRestricted(spot: Spot): boolean {
    return this.mission.restricted.some(({ level, points }) => level === spot.level && insidePolygon(points, spot))
  }
}
