// From definitions to missions proved and reviewed: builds, plays, tunes those that are lost, plays them in full and reviews them.
//   npm run missions:make -- bank museum       both at once, on the same two workers
//   npm run missions:make -- --aim=40 bank     tells when it ranks far from the 40th
//   npm run missions:make -- --no-tune bank    leaves the definition as it is when the mission is lost
//   npm run missions:make -- --fast bank       while writing: checks, then plays one game, 60 s of computing or SECONDS

import { writeFileSync } from 'node:fs'
import { constants, setPriority } from 'node:os'
import { fileOf, loadGame, REPORTS } from './game.mjs'
import { openPool } from './pool.mjs'
import { buildFiles } from './steps/build.mjs'
import { checkDefinition } from './steps/check.mjs'
import { measure, summaryOf } from './steps/play.mjs'
import { reviewMission } from './steps/review.mjs'
import { tuneDefinition } from './steps/tune.mjs'

const FAST_SECONDS = Number(process.env.SECONDS ?? 60)

const words = process.argv.slice(2)
const ids = words.filter((word) => !word.startsWith('--'))
const aimed = words.find((word) => word.startsWith('--aim='))?.slice('--aim='.length)
const aim = aimed === undefined ? undefined : Number(aimed)
if (!ids.length) throw new Error('Name the missions to make')
if (Number.isNaN(aim)) throw new Error('--aim takes a rank')

setPriority(constants.priority.PRIORITY_LOW)
const { game, close } = await loadGame()
const pool = openPool()

// A mission about to be tuned has no use for its other quick game once one is lost.
const untilLost = !words.includes('--no-tune')

const buildAndTry = async (id) => {
  const problem = buildFiles(game, id)
  return problem ? { problem } : measure(pool, id, { quick: true, untilLost })
}

// Neither tunes, ranks nor keeps a solution: only tells whether the way the definition is going holds.
const sketch = async (id) => {
  const blocked = checkDefinition(game, id)
  if (blocked.length) return [`✗ ${id}`, ...blocked.map((line) => `    ${line}`)].join('\n')
  const problem = buildFiles(game, id)
  if (problem) return `✗ ${id}: ${problem}`
  const { won, time, error, why } = await pool.play({ id, seed: 1, seconds: FAST_SECONDS })
  if (won) return `✓ ${id}: won one game in ${Math.round(time)} s, still to prove`
  return [`✗ ${id}`, ...(why ?? [error]).map((line) => `    ${line}`)].join('\n')
}

const make = async (id) => {
  let tweak = null
  let tried = await buildAndTry(id)
  if (tried.problem) return `✗ ${id}: ${tried.problem}`
  if (!tried.report.won) {
    if (words.includes('--no-tune')) return `✗ ${summaryOf(tried.report)}`
    tweak = await tuneDefinition(game, pool, id)
    if (!tweak) return `✗ ${summaryOf(tried.report)}`
    tried = await buildAndTry(id)
    if (tried.problem) return `✗ ${id}: ${tried.problem}`
  }
  const { report } = await measure(pool, id, { known: tried.games })
  const { place, remarks } = reviewMission(game, id, aim)
  writeFileSync(fileOf(REPORTS, id), `${JSON.stringify({ ...report, place, remarks, tweak }, null, 2)}\n`)
  return [
    `${report.won ? '✓' : '✗'} ${summaryOf(report)}`,
    `    ranks about ${place ?? '?'}`,
    ...(tweak ? [`    tuned: ${JSON.stringify(tweak)}`] : []),
    ...remarks.map((remark) => `    to improve: ${remark}`),
  ].join('\n')
}

// Each is told as soon as it is done.
await Promise.all(
  [...new Set(ids)].map(async (id) => {
    const text = await (words.includes('--fast') ? sketch(id) : make(id))
    if (text.startsWith('✗')) process.exitCode = 1
    console.log(text)
  }),
)
pool.close()
await close()
