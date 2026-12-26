// Writes the mission and the walkthrough of definitions, after checking them.
//   npm run missions:build -- bank museum     only these, all definitions without a name
import { readdirSync } from 'node:fs'
import { DEFINITIONS, loadGame } from './game.mjs'
import { buildFiles } from './steps/build.mjs'

const asked = process.argv.slice(2)
const ids = asked.length ? asked : readdirSync(DEFINITIONS).map((file) => file.replace('.json', ''))
const { game, close } = await loadGame()
for (const id of ids) {
  const problem = buildFiles(game, id)
  if (problem) process.exitCode = 1
  console.log(problem ? `✗ ${id}: ${problem}` : `✓ ${id}`)
}
await close()
