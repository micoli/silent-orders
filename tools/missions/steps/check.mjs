import { buildMission } from '../author.mjs'
import { DEFINITIONS, fileOf, readJson } from '../game.mjs'
import { problemOf } from './build.mjs'

// What rules a definition out without playing it, one line each. Writes nothing.
export const checkDefinition = (game, id) => {
  const built = buildMission(game, readJson(fileOf(DEFINITIONS, id)))
  const problem = problemOf(game, built)
  if (problem) return [problem]
  return game.precheck(game.compile(built.json), built.walk).flatMap(game.explain)
}
