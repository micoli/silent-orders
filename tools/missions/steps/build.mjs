import { existsSync, writeFileSync } from 'node:fs'
import { buildMission } from '../author.mjs'
import { fingerprintOf, isHandEdited } from '../fingerprint.mjs'
import { BUILT, DEFINITIONS, fileOf, MISSIONS, readJson, tidy, WALKTHROUGHS } from '../game.mjs'

export const problemOf = (game, { json, walk, problems }) => {
  if (problems.length) return problems.join(' | ')
  const world = game.rushThrough(game.compile(json), walk)
  return world.outcome === 'won' && world.alerts === 0 ? 'is won without looking at the guards' : null
}

// Writes the mission and the walkthrough of a definition. Returns what is wrong with it instead, null when all is well.
export const buildFiles = (game, id, { force = false } = {}) => {
  const built = buildMission(game, readJson(fileOf(DEFINITIONS, id)))
  const problem = problemOf(game, built)
  if (problem) return problem
  const file = fileOf(MISSIONS, id)
  const current = existsSync(file) ? readJson(file) : null
  const records = readJson(BUILT)
  if (!force && current && isHandEdited(current, records[id], built.json))
    return 'was changed by hand since its last build: put the changes in the definition, or overwrite them with missions:build -- --force'
  // Set by rank.mjs, from the games played.
  const { rank, par } = current ?? built.json
  writeFileSync(file, game.formatMission({ ...built.json, rank, par }))
  writeFileSync(fileOf(WALKTHROUGHS, id), `[\n${built.walk.map((step) => `  ${JSON.stringify(step)}`).join(',\n')}\n]\n`)
  tidy([file, fileOf(WALKTHROUGHS, id)])
  records[id] = fingerprintOf(readJson(file))
  writeFileSync(BUILT, `${JSON.stringify(Object.fromEntries(Object.entries(records).sort()), null, 2)}\n`)
  return null
}
