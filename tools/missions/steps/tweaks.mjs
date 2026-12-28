import { watchersOf, watchNames } from '../../../src/shared/mission/watch.ts'

const GUARD_STEPS = ['stun', 'knife', 'uniform', 'hide', 'snipe', 'drown', 'railgun']
const AWAY = [2.5, 4.5]
const TURNS = [-90, 90, 180]
const CAMERA_TURNS = [-45, 45]
const NARROW = 40
const LONGER = [4, 8]
const COVER = ['crate-stack', 'crate']
const BLAMED = 3
const EXIT = 4.5

const gapOf = (a, b) => (a.level === b.level ? Math.hypot(a.x - b.x, a.y - b.y) : 99)
const rounded = (value) => Math.round(value * 2) / 2
const along = (a, b) => [0, 0.25, 0.5, 0.75].map((t) => ({ level: a.level, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }))

const elementOf = (definition, name) => {
  const [kind, index] = name.split(' ')
  return definition[`${kind}s`][index]
}
// A camera stays where it is.
const patrolOf = (element) => element.patrol ?? [element]
const waysOf = (element) => {
  const patrol = patrolOf(element)
  return patrol.flatMap((stop, i) => along(stop, patrol[(i + 1) % patrol.length]))
}

// Whom the walkthrough counts on, who cannot be left out.
export const neededOf = (definition) => {
  const owners = watchersOf(definition)
  return definition.walkthrough.flatMap((step) => {
    const camera = (step.disable ?? step.hack)?.camera
    if (camera !== undefined) return [`camera ${camera}`]
    return GUARD_STEPS.filter((kind) => kind in step).map((kind) => owners[step[kind]])
  })
}

// The names of those that stood in the way, the worst first, then the others by their distance to where the player was stopped.
export const blamedOf = (definition, { watchers, barrages, at, goal }) => {
  const names = watchNames(definition)
  const shares = Object.fromEntries(names.map((name) => [name, 0]))
  for (const { watch, share } of [...watchers, ...barrages.flatMap((each) => each.watchers)]) shares[watch] += share
  const spots = [at, goal].filter(Boolean)
  const gapTo = (name) => Math.min(...waysOf(elementOf(definition, name)).flatMap((on) => spots.map((spot) => gapOf(on, spot))))
  const gaps = Object.fromEntries(names.map((name) => [name, gapTo(name)]))
  return names.sort((a, b) => shares[b] - shares[a] || gaps[a] - gaps[b])
}

const middleOf = ({ from, to }) => ({ level: from.level, x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 })

// Where someone would be seen: the watched parts of the way, else what they were after.
const spotsWatched = ({ barrages, goal, at }) => {
  const spots = barrages.map(middleOf)
  return spots.length ? spots : [goal ?? at]
}

const adding = (tweak, more) => ({
  ...tweak,
  moves: [...(tweak.moves ?? []), ...(more.moves ?? [])],
  cover: [...(tweak.cover ?? []), ...(more.cover ?? [])],
})

const roomAt = (levels, { level, x, y }) =>
  (levels[level].rooms ?? []).findIndex(
    ({ shape }) => x >= shape.x && x <= shape.x + shape.width && y >= shape.y && y <= shape.y + shape.height,
  )

// A camera turns away or sweeps less. A drone is not stopped by walls. A vehicle keeps to its way, which has room, but may stay longer.
const movesOf = (name, watch, spot, definition) => {
  const element = elementOf(definition, name)
  if (name.startsWith('camera')) return cameraMovesOf(element, watch)
  const { shifted, turned, held } = stopMovesOf(element.patrol, watch, spot, definition, name.startsWith('drone'))
  return name.startsWith('vehicle') ? held : [...shifted, ...turned, ...held]
}

const cameraMovesOf = ({ facing, sweep = 90 }, watch) =>
  [...CAMERA_TURNS.map((turn) => ({ facing: (facing + turn + 360) % 360 })), ...(sweep > NARROW ? [{ sweep: NARROW }] : [])].map(
    (change) => ({
      moves: [{ watch, change }],
    }),
  )

const stopMovesOf = (patrol, watch, spot, { width, height, levels }, isFlying) => {
  const gaps = patrol.map((stop) => gapOf(stop, spot))
  const near = gaps.indexOf(Math.min(...gaps))
  const far = gaps.indexOf(Math.max(...gaps))
  const stop = patrol[near]
  const length = Math.max(0.1, Math.hypot(stop.x - spot.x, stop.y - spot.y))
  const everywhere = AWAY.map((cells) => ({
    watch,
    stop: near,
    change: {
      x: rounded(Math.max(1, Math.min(width - 1, stop.x + ((stop.x - spot.x) / length) * cells))),
      y: rounded(Math.max(1, Math.min(height - 1, stop.y + ((stop.y - spot.y) / length) * cells))),
    },
  }))
  // A guard keeps to their room, or stays outdoors.
  const shifted = everywhere.filter(({ change }) => isFlying || roomAt(levels, { ...stop, ...change }) === roomAt(levels, stop))
  const turned = patrol.length > 1 && stop.facing === undefined ? [] : TURNS.map((turn) => ({ watch, stop: near, change: { facing: ((stop.facing ?? 0) + turn + 360) % 360 } })) // biome-ignore format: a choice
  const held = patrol.length > 1 ? LONGER.map((more) => ({ watch, stop: far, change: { wait: (patrol[far].wait ?? 0) + more } })) : []
  const each = (moves) => moves.map((move) => ({ moves: [move] }))
  return { shifted: each(shifted), turned: each(turned), held: each(held) }
}

// Nothing hides from a drone, which looks from above.
const coverFor = (name, spot, definition) => {
  if (name.startsWith('drone')) return []
  const [watch] = waysOf(elementOf(definition, name)).sort((a, b) => gapOf(a, spot) - gapOf(b, spot))
  const gap = gapOf(watch, spot)
  if (gap > 14 || gap < 3) return []
  const [dx, dy] = [(watch.x - spot.x) / gap, (watch.y - spot.y) / gap]
  const turn = Math.abs(dx) > Math.abs(dy) ? 1 : 0
  return COVER.map((model) => ({
    cover: [{ level: spot.level, model, x: rounded(spot.x + dx * 1.5), y: rounded(spot.y + dy * 1.5), turn }],
  }))
}

// Changes that keep everyone: a stop further away, a sentry or a camera turned, a longer wait at the far end, something to hide behind.
// `definition` already has the tweak, and is what the diagnosis names. `original` gives, for each of these names, the one before any was left out.
export const gentleTweaks = (definition, tweak, diagnosis, original) =>
  blamedOf(definition, diagnosis)
    .slice(0, BLAMED)
    .flatMap((name) =>
      spotsWatched(diagnosis).flatMap((spot) => [...movesOf(name, original(name), spot, definition), ...coverFor(name, spot, definition)]),
    )
    .map((more) => adding(tweak, more))

// How to call something before any of its kind was left out.
export const originalNames =
  (drop = []) =>
  (name) => {
    const [kind, index] = name.split(' ')
    let place = -1
    for (let left = Number(index) + 1; left; ) if (!drop.includes(`${kind} ${++place}`)) left--
    return `${kind} ${place}`
  }

// The corners of the map far from the team. None where they are in the vacuum, since nobody can wait there.
export const exitsOf = ({ airless, width, height, team }) => {
  if (airless) return []
  const corners = [[1, 1], [width - 5.5, 1], [1, height - 5.5], [width - 5.5, height - 5.5]] // biome-ignore format: a table
  return corners
    .filter(([x, y]) => team.every(({ start }) => Math.hypot(start.x - x - 2, start.y - y - 2) > 9))
    .map(([x, y]) => ({ level: 0, shape: { x, y, width: EXIT, height: EXIT } }))
}
