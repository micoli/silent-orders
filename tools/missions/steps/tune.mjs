import { writeFileSync } from 'node:fs'
import { formatMission } from '../../../src/shared/mission/format.ts'
import { watchersOf, watchNames } from '../../../src/shared/mission/watch.ts'
import { buildMission, tweaked } from '../author.mjs'
import { DEFINITIONS, fileOf, readJson, tidy } from '../game.mjs'
import { blamedOf, gentleTweaks, originalNames } from './tweaks.mjs'

const SECONDS = Number(process.env.SECONDS ?? 200)
const GENTLE_ROUNDS = 4
const ROUGH_ROUNDS = 5
const MILDER = [0, 0.3, 0.6]
const SEEDS = [1, 2]
const EXIT = 4.5
const GUARD_STEPS = ['stun', 'knife', 'uniform', 'hide', 'snipe', 'drown', 'railgun']

const attempt = async (pool, id, tweak) => {
  let score = 0
  let diagnosis = null
  const texts = []
  for (const seed of SEEDS) {
    const game = await pool.play({ id, tweak, seed, seconds: SECONDS })
    const good = game.won && !game.alarms
    score += good ? 100 : game.done + Math.min(0.9, game.time / 2000)
    texts.push(good ? `won in ${Math.round(game.time)} s` : (game.error ?? game.why?.[0] ?? 'won with an alarm'))
    if (good) continue
    diagnosis = game.diagnosis ?? null
    break
  }
  console.log(`${id} ${JSON.stringify(tweak)}: ${texts.join(', ')}`)
  return { tweak, score, diagnosis, ok: score === 100 * SEEDS.length }
}

const exitsOf = ({ width, height, team }) => {
  const corners = [[1, 1], [width - 5.5, 1], [1, height - 5.5], [width - 5.5, height - 5.5]] // biome-ignore format: a table
  return corners
    .filter(([x, y]) => team.every(({ start }) => Math.hypot(start.x - x - 2, start.y - y - 2) > 9))
    .map(([x, y]) => ({ level: 0, shape: { x, y, width: EXIT, height: EXIT } }))
}

// How watched the way that was lost is once changed, without playing. Null when the mission no longer holds together.
const exposureOf = (game, definition, tweak, failure) => {
  const { json, walk, problems } = buildMission(game, definition, tweak)
  if (problems.length) return null
  const mission = game.missionAfter(game.compile(json), walk.slice(0, failure.step))
  return game.diagnose(mission, walk, failure).exposure
}

// The change that clears the way most, then milder ones, which leave the guards more to watch.
const mostHopeful = (game, definition, tweaks, failure) => {
  const better = tweaks
    .map((tweak) => ({ tweak, exposure: exposureOf(game, definition, tweak, failure) }))
    .filter(({ exposure }) => exposure !== null && exposure < failure.exposure)
    .sort((a, b) => a.exposure - b.exposure)
  return [...new Set(MILDER.map((share) => better[Math.floor(better.length * share)]))].filter(Boolean)
}

// The guards the walkthrough counts on, which cannot be left out.
const guardsNeeded = (definition) => {
  const owners = watchersOf(definition)
  return definition.walkthrough.flatMap((step) => GUARD_STEPS.filter((kind) => kind in step).map((kind) => owners[step[kind]]))
}

// Looks for the smallest change that lets the simulated player win twice, and writes it in the definition.
// Returns it, or null when nothing was found.
export const tuneDefinition = async (game, pool, id) => {
  const definition = readJson(fileOf(DEFINITIONS, id))
  const needed = guardsNeeded(definition)
  let best = await attempt(pool, id, {})
  const closest = async (tweaks) =>
    (await Promise.all(tweaks.map((tweak) => attempt(pool, id, tweak)))).sort((a, b) => b.score - a.score)[0]

  for (let round = 0; round < GENTLE_ROUNDS && !best.ok && best.diagnosis; round++) {
    const tweaks = gentleTweaks(tweaked(definition, best.tweak), best.tweak, best.diagnosis, originalNames(best.tweak.drop))
    const hopeful = mostHopeful(game, definition, tweaks, best.diagnosis)
    const tries = await Promise.all(hopeful.map(async ({ tweak, exposure }) => ({ ...(await attempt(pool, id, tweak)), exposure })))
    // Among those that win, the one that leaves the most to avoid.
    const [next] = tries.sort((a, b) => b.score - a.score || b.exposure - a.exposure)
    if (!next || next.score <= best.score) break
    best = next
  }
  for (let round = 0; round < ROUGH_ROUNDS && !best.ok; round++) {
    const { tweak, diagnosis } = best
    const current = tweaked(definition, tweak)
    const blamed = (diagnosis ? blamedOf(current, diagnosis) : watchNames(current)).map(originalNames(tweak.drop))
    const fewer = blamed
      .filter((name) => !needed.includes(name))
      .slice(0, 3)
      .map((name) => ({ ...tweak, drop: [...(tweak.drop ?? []), name] }))
    const elsewhere = round ? [] : exitsOf(definition).map((extraction) => ({ ...tweak, extraction }))
    const next = await closest([...elsewhere, ...fewer])
    if (!next) break
    best = next
  }
  if (!best.ok) {
    console.log(`✗ ${id}: nothing found, closest ${JSON.stringify(best.tweak)}`)
    return null
  }
  writeFileSync(fileOf(DEFINITIONS, id), formatMission(tweaked(definition, best.tweak)))
  tidy([fileOf(DEFINITIONS, id)])
  console.log(`✓ ${id}: ${JSON.stringify(best.tweak)}`)
  return best.tweak
}
