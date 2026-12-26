import { constants, setPriority } from 'node:os'
import { buildMission } from './author.mjs'
import { DEFINITIONS, fileOf, loadGame, MISSIONS, readJson, WALKTHROUGHS } from './game.mjs'

setPriority(constants.priority.PRIORITY_LOW)
process.on('disconnect', () => process.exit(0))
const { game } = await loadGame()

// The simulated player gives up on the clock: moving it forward ends a game that takes too long to compute.
const now = Date.now
let end = Number.POSITIVE_INFINITY
Date.now = () => now() + (now() > end ? 1e7 : 0)

const missionOf = ({ id, tweak }) => {
  if (!tweak) return { json: game.missionSchema.parse(readJson(fileOf(MISSIONS, id))), walk: readJson(fileOf(WALKTHROUGHS, id)) }
  const { json, walk, problems } = buildMission(game, readJson(fileOf(DEFINITIONS, id)), tweak)
  if (problems.length) throw new Error(problems[0])
  return { json, walk }
}

const along = (a, b) => [0, 0.25, 0.5, 0.75].map((t) => ({ level: a.level, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }))

// The guards by their distance to where the player was stopped, or to what they were after.
const guardsNear = (json, world, stuck) => {
  const who =
    world.specialists.find(({ kind }) => stuck?.startsWith(kind)) ??
    world.specialists.find(({ kind }) => stuck?.includes(`"who":"${kind}"`)) ??
    world.specialists[0]
  const step = /"(?:take|charge)":(\d+)/.exec(stuck ?? '')
  const objective = step && json.objectives[Number(step[1])]
  const spots = [who, objective?.at ?? objective?.target].filter(Boolean)
  const reach = ({ patrol }) =>
    Math.min(
      ...patrol
        .flatMap((stop, i) => along(stop, patrol[(i + 1) % patrol.length]))
        .flatMap((at) => spots.map((spot) => (at.level === spot.level ? Math.hypot(at.x - spot.x, at.y - spot.y) : 99))),
    )
  return json.guards.map((guard, i) => [i, reach(guard)]).sort((a, b) => a[1] - b[1]).map(([i]) => i) // biome-ignore format: a chain
}

const play = ({ seed = 1, sloppy = false, seconds = 300, ...task }) => {
  const { json, walk } = missionOf(task)
  end = now() + seconds * 1000
  const { world, clicks, stuck } = game.playThrough(game.compile(json), walk, sloppy ? game.SLOPPY : game.STEADY, seed)
  end = Number.POSITIVE_INFINITY
  const won = world.outcome === 'won'
  const result = { won, time: world.time, clicks, alarms: world.alarms, stuck, done: world.done.filter(Boolean).length }
  return won && !world.alarms ? result : { ...result, near: guardsNear(json, world, stuck) }
}

process.on('message', ({ key, ...task }) => {
  let result
  try {
    result = play(task)
  } catch (error) {
    result = { won: false, time: 0, clicks: [], alarms: 0, stuck: error.message, done: 0, near: [] }
  }
  process.send({ key, result })
})
process.send({})
