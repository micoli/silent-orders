// Writes the mission and the walkthrough of definitions, after checking them.
//   npm run missions:build -- bank museum     only these, all definitions without a name
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { buildMission } from './author.mjs'
import { DEFINITIONS, fileOf, loadGame, MISSIONS, readJson, tidy, WALKTHROUGHS } from './game.mjs'

const asked = process.argv.slice(2)
const ids = asked.length ? asked : readdirSync(DEFINITIONS).map((file) => file.replace('.json', ''))
const { game, close } = await loadGame()

const problemOf = ({ json, walk, problems }) => {
  if (problems.length) return problems.join(' | ')
  const world = game.rushThrough(game.compile(json), walk)
  return world.outcome === 'won' && world.alerts === 0 ? 'is won without looking at the guards' : null
}

const written = []
for (const id of ids) {
  const built = buildMission(game, readJson(fileOf(DEFINITIONS, id)))
  const problem = problemOf(built)
  if (problem) {
    console.log(`✗ ${id}: ${problem}`)
    process.exitCode = 1
    continue
  }
  const file = fileOf(MISSIONS, id)
  // Set by rank.mjs, from the games played.
  const { rank, par } = existsSync(file) ? readJson(file) : built.json
  writeFileSync(file, game.formatMission({ ...built.json, rank, par }))
  writeFileSync(fileOf(WALKTHROUGHS, id), `[\n${built.walk.map((step) => `  ${JSON.stringify(step)}`).join(',\n')}\n]\n`)
  written.push(file, fileOf(WALKTHROUGHS, id))
  console.log(`✓ ${id}`)
}
tidy(written)
await close()
