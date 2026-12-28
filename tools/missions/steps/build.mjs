import { existsSync, writeFileSync } from 'node:fs'
import { buildMission } from '../author.mjs'
import { DEFINITIONS, fileOf, MISSIONS, readJson, tidy, WALKTHROUGHS } from '../game.mjs'

export const problemOf = (game, { json, walk, problems }) => {
  if (problems.length) return problems.join(' | ')
  const world = game.rushThrough(game.compile(json), walk)
  return world.outcome === 'won' && world.alerts === 0 ? 'is won without looking at the guards' : null
}

// Writes the mission and the walkthrough of a definition. Returns what is wrong with it instead, null when all is well.
export const buildFiles = (game, id) => {
  const built = buildMission(game, readJson(fileOf(DEFINITIONS, id)))
  const problem = problemOf(game, built)
  if (problem) return problem
  const file = fileOf(MISSIONS, id)
  // Set by rank.mjs, from the games played.
  const { rank, par } = existsSync(file) ? readJson(file) : built.json
  writeFileSync(file, game.formatMission({ ...built.json, rank, par }))
  writeFileSync(fileOf(WALKTHROUGHS, id), `[\n${built.walk.map((step) => `  ${JSON.stringify(step)}`).join(',\n')}\n]\n`)
  tidy([file, fileOf(WALKTHROUGHS, id)])
  return null
}
