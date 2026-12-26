// From definitions to missions proved and reviewed: builds, plays, tunes those that are lost, plays them in full and reviews them.
//   npm run missions:make -- bank museum
//   npm run missions:make -- --aim=40 bank     tells when it ranks far from the 40th
//   npm run missions:make -- --no-tune bank    leaves the definition as it is when the mission is lost

import { writeFileSync } from 'node:fs'
import { constants, setPriority } from 'node:os'
import { fileOf, loadGame, REPORTS } from './game.mjs'
import { openPool } from './pool.mjs'
import { buildFiles } from './steps/build.mjs'
import { measure, summaryOf } from './steps/play.mjs'
import { reviewMission } from './steps/review.mjs'
import { tuneDefinition } from './steps/tune.mjs'

const words = process.argv.slice(2)
const ids = words.filter((word) => !word.startsWith('--'))
const aimed = words.find((word) => word.startsWith('--aim='))?.slice('--aim='.length)
const aim = aimed === undefined ? undefined : Number(aimed)
if (!ids.length) throw new Error('Name the missions to make')
if (Number.isNaN(aim)) throw new Error('--aim takes a rank')

setPriority(constants.priority.PRIORITY_LOW)
const { game, close } = await loadGame()
const pool = openPool()

const buildAndTry = async (id) => {
  const problem = buildFiles(game, id)
  return problem ? { problem } : measure(pool, id, { quick: true })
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

for (const id of ids) {
  const text = await make(id)
  if (text.startsWith('✗')) process.exitCode = 1
  console.log(text)
}
pool.close()
await close()
