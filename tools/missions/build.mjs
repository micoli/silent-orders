// Writes the mission and the walkthrough of definitions, after checking them.
//   npm run missions:build -- bank museum     only these, all definitions without a name
//   npm run missions:build -- --force bank    overwrites a mission changed by hand
import { readdirSync } from 'node:fs'
import { DEFINITIONS, loadGame } from './game.mjs'
import { buildFiles } from './steps/build.mjs'

const args = process.argv.slice(2)
const force = args.includes('--force')
const asked = args.filter((arg) => arg !== '--force')
if (force && !asked.length) throw new Error('Name the missions to overwrite')
const ids = asked.length ? asked : readdirSync(DEFINITIONS).map((file) => file.replace('.json', ''))
const { game, close } = await loadGame()
for (const id of ids) {
  const problem = buildFiles(game, id, { force })
  if (problem) process.exitCode = 1
  console.log(problem ? `✗ ${id}: ${problem}` : `✓ ${id}`)
}
await close()
