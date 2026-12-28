// Tells in seconds which steps of definitions cannot be done, without playing them nor writing anything.
//   npm run missions:check -- bank museum     only these, all definitions without a name
import { readdirSync } from 'node:fs'
import { constants, setPriority } from 'node:os'
import { DEFINITIONS, loadGame } from './game.mjs'
import { checkDefinition } from './steps/check.mjs'

const asked = process.argv.slice(2)
const ids = asked.length ? asked : readdirSync(DEFINITIONS).map((file) => file.replace('.json', ''))
setPriority(constants.priority.PRIORITY_LOW)
const { game, close } = await loadGame()
for (const id of ids) {
  const lines = checkDefinition(game, id)
  if (lines.length) process.exitCode = 1
  console.log(lines.length ? [`✗ ${id}`, ...lines.map((line) => `    ${line}`)].join('\n') : `✓ ${id}`)
}
await close()
