// Plays missions like one person would, keeps a won game of each and measures how forgiving they are.
//   npm run playtest -- mill embassy          only these, all missions without a name
//   npm run playtest -- --quick mill          two games instead of ten
//   WORKERS=4 npm run playtest                four games at once instead of two
import { readdirSync } from 'node:fs'
import { WALKTHROUGHS } from './game.mjs'
import { openPool } from './pool.mjs'
import { measure, summaryOf } from './steps/play.mjs'

const words = process.argv.slice(2)
const quick = words.includes('--quick')
const asked = words.filter((word) => !word.startsWith('--'))
const ids = asked.length ? asked : readdirSync(WALKTHROUGHS).map((file) => file.replace('.json', ''))

const pool = openPool()
await Promise.all(
  ids.map(async (id) => {
    const { report } = await measure(pool, id, { quick })
    if (!report.won) process.exitCode = 1
    console.log(summaryOf(report))
  }),
)
pool.close()
