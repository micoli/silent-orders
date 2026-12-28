import { constants, setPriority } from 'node:os'
import { buildMission } from './author.mjs'
import { DEFINITIONS, fileOf, filesOf, loadGame, readJson } from './game.mjs'

setPriority(constants.priority.PRIORITY_LOW)
process.on('disconnect', () => process.exit(0))
const { game } = await loadGame()

// The simulated player gives up on the clock: moving it forward ends a game that takes too long to compute.
const now = Date.now
let end = Number.POSITIVE_INFINITY
Date.now = () => now() + (now() > end ? 1e7 : 0)

const missionOf = ({ id, tweak }) => {
  const files = filesOf(id)
  if (!tweak) return { json: game.missionSchema.parse(readJson(files.mission)), walk: readJson(files.walkthrough) }
  const { json, walk, problems } = buildMission(game, readJson(fileOf(DEFINITIONS, id)), tweak)
  if (problems.length) throw new Error(problems[0])
  return { json, walk }
}

const play = ({ seed = 1, sloppy = false, seconds = 300, ...task }) => {
  const { json, walk } = missionOf(task)
  end = now() + seconds * 1000
  const { world, clicks, failure, lowest } = game.playThrough(game.compile(json), walk, sloppy ? game.SLOPPY : game.STEADY, seed)
  end = Number.POSITIVE_INFINITY
  const air = Object.values(lowest)
  const result = {
    won: !failure,
    time: world.time,
    clicks,
    alarms: world.alarms,
    done: world.done.filter(Boolean).length,
    // The least air anyone had, as a share of the supply.
    ...(air.length && { lowestAir: Math.round((Math.min(...air) / world.mission.airSupply) * 100) }),
  }
  if (!failure) return result
  const diagnosis = game.diagnose(world.mission, walk, failure)
  return { ...result, diagnosis, why: game.explain(diagnosis) }
}

process.on('message', ({ key, ...task }) => {
  let result
  try {
    result = play(task)
  } catch (error) {
    result = { won: false, time: 0, clicks: [], alarms: 0, done: 0, error: error.message }
  }
  process.send({ key, result })
})
process.send({})
