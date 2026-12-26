// Looks for the smallest change that lets the simulated player win a definition twice, and writes it there, to build and play again.
//   npm run missions:tune -- bank museum
import { constants, setPriority } from 'node:os'
import { loadGame } from './game.mjs'
import { openPool } from './pool.mjs'
import { tuneDefinition } from './steps/tune.mjs'

const ids = process.argv.slice(2)
if (!ids.length) throw new Error('Name the missions to tune')
setPriority(constants.priority.PRIORITY_LOW)
const { game, close } = await loadGame()
const pool = openPool()
const found = await Promise.all(ids.map((id) => tuneDefinition(game, pool, id)))
if (found.includes(null)) process.exitCode = 1
pool.close()
await close()
