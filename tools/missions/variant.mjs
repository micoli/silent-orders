// Proves the evolved version of a mission: it is won with every event fired, and lost without the ability of each specialist.
//   npm run missions:variant -- amsterdam-registry
//   npm run missions:variant -- --quick amsterdam-registry     two games, no removal proof
//   npm run missions:variant -- --only=spy amsterdam-registry  the removal proof of one specialist
import { fileOf, filesOf, loadGame, MISSIONS, readJson, VARIANTS } from './game.mjs'
import { openPool } from './pool.mjs'
import { measure, summaryOf } from './steps/play.mjs'

// The steps which only need someone to walk there.
const ANYONE = ['go', 'take', 'escort', 'wait']

const words = process.argv.slice(2)
const quick = words.includes('--quick')
const only = words.find((word) => word.startsWith('--only='))?.slice('--only='.length)
const { game, close } = await loadGame()
const pool = openPool()
for (const base of words.filter((word) => !word.startsWith('--'))) {
  const variant = game.variantSchema.parse(readJson(fileOf(VARIANTS, base)))
  const json = game.applyVariant(game.missionSchema.parse(readJson(fileOf(MISSIONS, base))), variant)
  const walk = readJson(filesOf(json.id).walkthrough)
  const problems = game.missionProblems(json)
  const rushed = !problems.length && game.rushThrough(game.compile(json), walk)
  if (rushed?.outcome === 'won' && !rushed.alerts) problems.push('is won without looking at the guards')
  if (problems.length) {
    console.log(`✗ ${json.id}: ${problems.join(' | ')}`)
    process.exitCode = 1
    continue
  }
  const team = only ? json.team.filter(({ specialist }) => specialist === only) : json.team
  if (!team.length) {
    console.log(`✗ ${json.id}: no ${only} in the team (${json.team.map(({ specialist }) => specialist).join(', ')})`)
    process.exitCode = 1
    continue
  }
  if (!only) {
    const { report } = await measure(pool, json.id, { quick })
    console.log(summaryOf(report))
    if (!report.won) process.exitCode = 1
    if (!report.won || quick) continue
  }
  for (const { specialist } of team) {
    const kept = walk.filter((step) => step.who !== specialist || ANYONE.some((each) => each in step))
    const needed = json.objectives.some(({ kind, optional }) => kind === 'destroy' && !optional) && specialist === 'sapper'
    if (needed) {
      console.log(`    without ${specialist}: needed by an objective`)
      continue
    }
    if (kept.length === walk.length) {
      console.log(`✗ without ${specialist}: nothing of theirs in the walkthrough`)
      process.exitCode = 1
      continue
    }
    const games = await Promise.all([1, 2].map((seed) => pool.play({ id: json.id, walk: kept, seed })))
    const won = games.some((each) => each.won && !each.alarms)
    console.log(`${won ? '✗' : '✓'} without ${specialist}: ${won ? 'still won' : (games[0].why?.[0] ?? games[0].error)}`)
    if (won) process.exitCode = 1
  }
}
pool.close()
await close()
