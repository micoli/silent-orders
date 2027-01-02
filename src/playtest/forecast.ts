import { angleGap, radians } from '../shared/geometry/angle'
import { distance, insidePolygon } from '../shared/geometry/polygon'
import { lerp } from '../shared/geometry/segment'
import { blownOf, carries, isInVacuum, LEVEL_HEIGHT, type Link, type Mission, NODE_STEP } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import { canSee } from '../shared/space/sight'
import { heightOf, inAirlock } from '../shared/world/body'
import { isParted, isPeopled, isRestricted, partitionsAround, peopleAt } from '../shared/world/crowd'
import { coneOf, type Guard, guardEye } from '../shared/world/guard'
import { CHEST, CROWD, NOISE, OFFICER_EXPOSES, TICK_SECONDS } from '../shared/world/rules'
import type { Uniform } from '../shared/world/specialist'
import { World } from '../shared/world/world'

export const FRAME = 0.25
const STRIDE = 9
const OFFICER = 1
const MACHINE = 2
const ABOARD = 4
const DOG = 8

interface Around {
  poses: Pose[]
  data: Float64Array
}
export const HORIZON = 120
const TICKS = Math.round(FRAME / TICK_SECONDS)
// What a careful player leaves between them and a cone.
const SPARE = { cells: 0.5, steps: 0.4, angle: radians(6) }

type Watcher = Pick<Guard, 'id' | 'kind' | 'level' | 'x' | 'y' | 'z' | 'facing' | 'condition' | 'state' | 'machine' | 'ride' | 'hacked'> & {
  blinded: boolean
  // A dog on its way to a steak sees nobody.
  feeding: boolean
  // The airlock they are going through, where they see nothing.
  airlock: string | null
}

// One position a guard holds or passes through, and all the frames in which they do.
interface Pose {
  guard: Watcher
  ahead: { x: number; y: number }
  // First and last frame of each unbroken stretch.
  runs: [number, number][]
  count: number
  cone: { near: number; far: number; cosine: number }
  // Whether they see the spots around, by spot and posture.
  sight: Map<number, boolean>
}

export interface Look {
  crawling: boolean
  uniform: Uniform | null
  // The uniform of a guard without a suit fools nobody in the vacuum.
  suitless?: boolean
  // No passer-by hides them: they act, carry a body or draw a weapon.
  bare?: boolean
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
// Side, in cells, of the squares by which the poses are sorted.
const AREA = 4

// The same whichever way it is taken.
const airlockKey = ({ from, to }: Link): string =>
  [from, to]
    .map(({ level, x, y }) => `${level}/${x}/${y}`)
    .sort()
    .join()

const openingsOf = ({ mission, done, breaches, lockedAirlocks, events, guards, steaks, charges }: World): string =>
  `${breaches.join()}/${lockedAirlocks.join()}/${events.map(({ fired }) => fired).join()}/${guards.length}/${blownOf(mission, done).join()}/${steaks.map(({ dog }) => dog).join()}/${charges.filter(({ timed }) => timed).length}`
// A click lands beside a spot, where a corner may no longer hide anyone.
const AROUND = [[0, 0], [-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] // biome-ignore format: offsets

// What is seen from each place does not change during a mission: fences never hide anything.
const sightsIn = new WeakMap<Mission, Map<string, Pose['sight']>>()

const watcherOf = (guard: Guard, feeding: boolean): Watcher => {
  const { id, kind, level, x, y, z, facing, condition, state, machine, ride, hacked, blind } = guard
  const airlock = inAirlock(guard) ? airlockKey(guard.legs[0]!.link!) : null
  return {
    id,
    kind,
    level,
    x,
    y,
    z,
    facing,
    condition,
    state,
    machine,
    ride: ride && { ...ride },
    hacked,
    blinded: blind > 0,
    airlock,
    feeding,
  }
}

// The world as it goes when nobody disturbs it.
export const undisturbed = (original: Mission, world: World): World => {
  const copy = World.restore(original, world.save())
  // Nobody foresees an event: in the forecast, what has not happened never does.
  for (const event of copy.events) if (!event.fired) Object.assign(event, { warned: Number.MAX_VALUE })
  // Only someone talking to a guard changes what the guards do.
  const speakers = copy.specialists.filter(({ order }) => order?.do === 'talk')
  copy.specialists.splice(0, copy.specialists.length, ...speakers)
  return copy
}

// Where guards will be if nobody disturbs them, which a player learns by watching them for a while.
export class Forecast {
  private readonly mission: Mission
  private readonly frames: Watcher[][] = []
  private readonly poses: Pose[]
  // The poses which reach into a square, filled when first asked.
  private readonly areas = new Map<number, Around>()
  private readonly start: number
  private readonly charges: number[]
  private readonly unlocked: number
  private readonly openings: string
  private readonly panels: number[]
  private readonly free = new Map<string, Interval[]>()
  private readonly known = new Map<number, SafeInterval[]>()
  private intervals = 0
  // Where the passers-by are at each frame.
  private passers?: ReturnType<typeof peopleAt>[]
  private readonly among = new Map<string, (frame: number) => boolean>()

  constructor(
    original: Mission,
    world: World,
    // In seconds, before and after a guard looks.
    private readonly caution: number,
  ) {
    const copy = undisturbed(original, world)
    // A cut fence hid nothing, a door did.
    const isChanged =
      world.unlocked.length ||
      world.breaches.length ||
      world.lockedAirlocks.length ||
      world.events.some(({ fired }) => fired) ||
      blownOf(world.mission, world.done).length
    this.mission = isChanged ? world.mission : original
    this.unlocked = world.unlocked.length
    this.openings = openingsOf(world)
    this.panels = world.charges.flatMap(({ panel }) => panel ?? [])
    this.start = world.time
    this.charges = world.charges.flatMap(({ objective }) => objective ?? [])
    for (let i = 0; i <= HORIZON / FRAME; i++) {
      this.frames.push(
        copy.guards.map((guard) =>
          watcherOf(
            guard,
            copy.steaks.some(({ dog }) => dog === guard.id),
          ),
        ),
      )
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
      this.openings !== openingsOf(world) ||
      world.charges.some(({ objective }) => objective !== undefined && !this.charges.includes(objective)) ||
      world.charges.some(({ panel }) => panel !== undefined && !this.panels.includes(panel))
    )
      return false
    return world.guards.every((guard, i) => {
      const { condition, state, facing, hacked, blinded, feeding: _, ...at } = frame[i]!
      if (guard.hacked !== hacked || guard.blind > 0 !== blinded) return false
      const isAsExpected = distance(guard, at) < 0.45 && Math.abs(angleGap(guard.facing, facing)) < 0.6
      return guard.carried || (guard.condition === condition && guard.state === state && (condition !== 'up' || isAsExpected))
    })
  }

  guardAt(id: number, time: number): Watcher | undefined {
    return this.frames[Math.round((time - this.start) / FRAME)]?.find((guard) => guard.id === id)
  }

  // When nobody would notice someone at the node closest to a spot. A bold player leaves no spare time.
  safeAt({ level, x, y }: Spot, { crawling, uniform: worn, suitless, bare }: Look, bold = false, height = heightOf(level)): SafeInterval[] {
    const [column, row] = [Math.round(x / NODE_STEP), Math.round(y / NODE_STEP)]
    const uniform = suitless && isInVacuum(this.mission, { level, x, y }) ? null : worn
    const uncovered = !!bare && isPeopled(this.mission)
    const look = (crawling ? 1 : 0) + (uniform === null ? 0 : uniform === 'guard' ? 2 : 4) + (bold ? 8 : 0) + (uncovered ? 16 : 0)
    const above = Math.round((height - heightOf(level) + LEVEL_HEIGHT) * 2)
    const key = (((above * 4 + level) * 256 + row) * 256 + column) * 32 + look
    const known = this.known.get(key)
    if (known) return known
    const safe = this.intervalsAt({ level, x: column * NODE_STEP, y: row * NODE_STEP, z: height }, { crawling, uniform, bare }, key, bold)
    this.known.set(key, safe)
    return safe
  }

  // When nobody would notice someone during the whole way through a link.
  safeOn(link: Link, look: Look): Interval[] {
    // Nobody is seen inside an airlock, but they have to wait for it to be free.
    if (link.kind === 'airlock') return this.freeOf(link)
    const { from, to } = link
    const [bottom, top] = [heightOf(from.level), heightOf(to.level)]
    return [0.25, 0.5, 0.75]
      .map((done): Interval[] => this.safeAt({ level: from.level, ...lerp(from, to, done) }, look, false, bottom + (top - bottom) * done))
      .reduce(shared)
  }

  private freeOf(link: Link): Interval[] {
    const key = airlockKey(link)
    const known = this.free.get(key)
    if (known) return known
    const free = this.clearIntervals(this.frames.map((guards) => guards.some(({ airlock }) => airlock === key)))
    this.free.set(key, free)
    return free
  }

  private clearIntervals(taken: ArrayLike<number | boolean>): Interval[] {
    const count = this.frames.length
    const intervals: Interval[] = []
    let from: number | null = null
    for (let i = 0; i <= count; i++) {
      const clear = i < count && !taken[i]
      if (clear && from === null) from = this.start + i * FRAME
      if (clear || from === null) continue
      intervals.push({ from, to: i === count ? Number.POSITIVE_INFINITY : this.start + (i - 1) * FRAME })
      from = null
    }
    return intervals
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
        if (guard.condition !== 'up' || guard.hacked || guard.blinded || guard.airlock || guard.feeding) continue
        const { id, z, facing } = guard
        const [x, y] = [Math.round(guard.x * EYE_GRID) / EYE_GRID, Math.round(guard.y * EYE_GRID) / EYE_GRID]
        const eye = `${x}/${y}/${z.toFixed(1)}`
        const key = `${id}/${eye}/${facing.toFixed(1)}`
        const pose = poses.get(key)
        if (pose) {
          const last = pose.runs.at(-1)!
          if (last[1] === frame - 1) last[1] = frame
          else pose.runs.push([frame, frame])
          pose.count++
          continue
        }
        const sight = sights.get(eye) ?? new Map<number, boolean>()
        sights.set(eye, sight)
        poses.set(key, {
          guard,
          ahead: { x: Math.cos(facing), y: Math.sin(facing) },
          runs: [[frame, frame]],
          count: 1,
          cone: widened(guard),
          sight,
        })
      }
    })
    return [...poses.values()]
  }

  // For how much of the time each guard would notice someone at a spot, by the id of the guard.
  watchersAt(spot: Spot, look: Look): Map<number, number> {
    const shares = new Map<number, number>()
    this.forNoticing({ ...spot, z: heightOf(spot.level) }, look, ({ guard, count }) => {
      shares.set(guard.id, (shares.get(guard.id) ?? 0) + count / this.frames.length)
    })
    return shares
  }

  // Those which can reach a spot, so that the others are not looked at each time. Their numbers are laid flat.
  private posesAround({ x, y }: Spot): Around {
    const [column, row] = [Math.floor(x / AREA), Math.floor(y / AREA)]
    const key = row * 1024 + column
    const known = this.areas.get(key)
    if (known) return known
    const poses = this.poses.filter(({ guard, cone }) => {
      const reach = Math.max(cone.near, cone.far, OFFICER_EXPOSES.reach) + SPARE.cells
      const dx = Math.max(column * AREA - guard.x, 0, guard.x - (column + 1) * AREA)
      const dy = Math.max(row * AREA - guard.y, 0, guard.y - (row + 1) * AREA)
      return dx * dx + dy * dy <= reach * reach
    })
    const data = new Float64Array(poses.length * STRIDE)
    poses.forEach(({ guard, ahead, cone }, i) => {
      const flags =
        (guard.kind === 'officer' ? OFFICER : 0) |
        (guard.machine ? MACHINE : 0) |
        (guard.ride?.aboard ? ABOARD : 0) |
        (guard.kind === 'dog' ? DOG : 0)
      data.set([guard.x, guard.y, guard.z, ahead.x, ahead.y, cone.near, cone.far, cone.cosine, flags], i * STRIDE)
    })
    const around = { poses, data }
    this.areas.set(key, around)
    return around
  }

  // `key` names the spot and the posture, to look only once from each place.
  private forNoticing(spot: Spot & { z: number }, look: Look, found: (pose: Pose) => void, key?: number): void {
    const disguised = look.uniform !== null && (look.uniform === 'officer' || !this.isRestricted(spot))
    const chest = { x: spot.x, y: spot.y, z: spot.z + (look.crawling ? CHEST.crawling : CHEST.standing) }
    const { crawling } = look
    const { x: sx, y: sy, z: sz } = spot
    const earshot = (NOISE.walk + SPARE.steps) ** 2
    const { poses, data } = this.posesAround(spot)
    for (let n = 0, at = 0; n < poses.length; n++, at += STRIDE) {
      const flags = data[at + 8]!
      // Uniforms do not fool a dog.
      const isFooled = disguised && !(flags & DOG)
      if (isFooled && !(flags & OFFICER)) continue
      const reach = (isFooled ? OFFICER_EXPOSES.reach : data[at + (crawling ? 5 : 6)]!) + SPARE.cells
      const dx = sx - data[at]!
      const dy = sy - data[at + 1]!
      const gap = dx * dx + dy * dy
      const inEarshot = !(flags & (MACHINE | ABOARD | DOG)) && !crawling && !disguised && Math.abs(data[at + 2]! - sz) < 1 && gap <= earshot
      const heard = inEarshot && carries(this.mission, spot, poses[n]!.guard)
      if (
        gap > reach * reach ||
        ((flags & MACHINE || gap > 1) && !heard && dx * data[at + 3]! + dy * data[at + 4]! < data[at + 7]! * Math.sqrt(gap))
      )
        continue
      const pose = poses[n]!
      const { guard, sight } = pose
      let seen = key === undefined ? undefined : sight.get(key)
      if (seen === undefined) {
        const eye = guardEye(guard as unknown as Guard)
        seen = AROUND.some(([x, y]) => canSee(this.mission, eye, { ...chest, x: chest.x + x!, y: chest.y + y! }))
        if (key !== undefined) sight.set(key, seen)
      }
      if (seen) found(pose)
    }
  }

  // Whether passers-by hide someone there, as the rules have it in the closest frame.
  isCovered(spot: Spot, time: number): boolean {
    const key = `${spot.level}/${spot.x}/${spot.y}`
    let isHidden = this.among.get(key)
    if (!isHidden) {
      isHidden = isRestricted(this.mission, spot) ? () => false : this.coverOf(spot, true)
      this.among.set(key, isHidden)
    }
    return isHidden(Math.min(this.frames.length - 1, Math.max(0, Math.round((time - this.start) / FRAME))))
  }

  // Whether passers-by hide a spot in a frame. A careful player wants them a little closer, and a moment before and after.
  // Each frame is only looked at once asked.
  private coverOf(spot: Spot, bold: boolean): (frame: number) => boolean {
    this.passers ??= this.frames.map((_, i) => peopleAt(this.mission, this.start + i * FRAME))
    const passers = this.passers
    const reach = bold ? CROWD.reach : CROWD.reach - SPARE.cells
    const partitions = partitionsAround(this.mission, spot, reach)
    // 0 unknown, 1 hidden, 2 in the open.
    const known = new Uint8Array(passers.length)
    const isHidden = (frame: number): boolean => {
      if (frame < 0 || frame >= passers.length) return true
      if (!known[frame]) {
        let around = 0
        for (const each of passers[frame]!) {
          if (each.level !== spot.level || (each.x - spot.x) ** 2 + (each.y - spot.y) ** 2 > reach * reach) continue
          if (!isParted(partitions, spot, each) && ++around >= CROWD.around) break
        }
        known[frame] = around >= CROWD.around ? 1 : 2
      }
      return known[frame] === 1
    }
    return bold ? isHidden : (frame) => isHidden(frame) && isHidden(frame - 1) && isHidden(frame + 1)
  }

  private intervalsAt(spot: Spot & { z: number }, look: Look, key: number, bold: boolean): SafeInterval[] {
    const spare = bold ? 0 : Math.round(this.caution / FRAME)
    const watched = new Uint8Array(this.frames.length)
    const isHideable = isPeopled(this.mission) && !look.crawling && !look.bare && !isRestricted(this.mission, spot)
    let isCovered: ((frame: number) => boolean) | undefined
    this.forNoticing(
      spot,
      look,
      ({ guard, runs }) => {
        // A dog, and an officer close by, see through the crowd.
        const isExposing =
          guard.kind === 'dog' || (guard.kind === 'officer' && distance(guard, spot) <= OFFICER_EXPOSES.reach + SPARE.cells)
        if (isHideable && !isExposing) isCovered ??= this.coverOf(spot, bold)
        for (const [first, last] of runs) {
          const [from, to] = [Math.max(0, first - spare), Math.min(watched.length, last + spare + 1)]
          if (!isHideable || isExposing) watched.fill(1, from, to)
          else for (let i = from; i < to; i++) watched[i] ||= isCovered!(i) ? 0 : 1
        }
      },
      key,
    )
    return this.clearIntervals(watched).map((interval) => ({ id: ++this.intervals, ...interval }))
  }

  private isRestricted(spot: Spot): boolean {
    return this.mission.restricted.some(({ level, points }) => level === spot.level && insidePolygon(points, spot))
  }
}
