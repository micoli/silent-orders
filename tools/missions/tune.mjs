// Looks for the smallest change that lets the simulated player win a definition twice, and writes it there.
//   npm run missions:tune -- bank museum
import { writeFileSync } from 'node:fs'
import { parts, tweaked } from './author.mjs'
import { DEFINITIONS, fileOf, readJson } from './game.mjs'
import { openPool } from './pool.mjs'

const SECONDS = Number(process.env.SECONDS ?? 200)
const ROUNDS = 5
const SEEDS = [1, 2]
const EXIT = 4.5

const ids = process.argv.slice(2)
if (!ids.length) throw new Error('Name the missions to tune')
const pool = openPool()

const attempt = async (id, tweak) => {
  let score = 0
  let near = []
  const texts = []
  for (const seed of SEEDS) {
    const game = await pool.play({ id, tweak, seed, seconds: SECONDS })
    const good = game.won && !game.alarms
    score += good ? 100 : game.done + Math.min(0.9, game.time / 2000)
    texts.push(good ? `won in ${Math.round(game.time)} s` : (game.stuck ?? 'won with an alarm'))
    if (good) continue
    near = game.near
    break
  }
  console.log(`${id} ${JSON.stringify(tweak)}: ${texts.join(', ')}`)
  return { tweak, score, near, ok: score === 100 * SEEDS.length }
}

const exitsOf = ({ w, h, team }) => {
  const starts = parts(team).map((each) => each.split(/\s+/).slice(1, 3).map(Number))
  const corners = [[1, 1], [w - 5.5, 1], [1, h - 5.5], [w - 5.5, h - 5.5]] // biome-ignore format: a table
  return corners
    .filter(([x, y]) => starts.every(([a, b]) => Math.hypot(a - x - 2, b - y - 2) > 9))
    .map(([x, y]) => `${x} ${y} ${EXIT} ${EXIT}`)
}

const tune = async (id) => {
  const definition = readJson(fileOf(DEFINITIONS, id))
  const guards = parts(definition.guards).map((_, i) => i)
  let best = await attempt(id, {})
  for (let round = 0; round < ROUNDS && !best.ok; round++) {
    const gone = best.tweak.drop ?? []
    const left = guards.filter((i) => !gone.includes(i))
    const fewer = best.near.slice(0, 3).map((i) => ({ ...best.tweak, drop: [...gone, left[i]] }))
    const elsewhere = round ? [] : exitsOf(definition).map((ex) => ({ ex }))
    const tries = await Promise.all([...elsewhere, ...fewer].map((tweak) => attempt(id, tweak)))
    if (!tries.length) break
    best = tries.sort((a, b) => b.score - a.score)[0]
  }
  if (!best.ok) return console.log(`✗ ${id}: nothing found, closest ${JSON.stringify(best.tweak)}`)
  writeFileSync(fileOf(DEFINITIONS, id), `${JSON.stringify(tweaked(definition, best.tweak), null, 2)}\n`)
  console.log(`✓ ${id}: ${JSON.stringify(best.tweak)}, to build and play again`)
}

await Promise.all(ids.map(tune))
pool.close()
