import { mkdirSync, writeFileSync } from 'node:fs'
import { fileOf, filesOf, isDraft, isVariant, REPORTS, readJson, STATS, tidy } from '../game.mjs'
import { playGames } from './games.mjs'

const CALM_PACE = 28
const QUICK = [1, 2].map((seed) => ({ seed, sloppy: false }))
const FULL = [
  ...[1, 2, 3, 4].map((seed) => ({ seed, sloppy: false })),
  ...[100, 101, 102, 103, 104, 105].map((seed) => ({ seed, sloppy: true })),
]

const wins = (games) => games.filter(({ won }) => won).length
const paceOf = ({ clicks, time }) => (clicks.length / time) * 60

const verdictOf = (game) => {
  if (!game.won) return game.error ?? game.why[0]
  if (game.unfired) return 'won before every event'
  if (game.alarms) return 'won with an alarm'
  return paceOf(game) < CALM_PACE ? null : `won in a hurry, with ${paceOf(game).toFixed(1)} orders a minute`
}

const keep = (id, kept, steady, sloppy) => {
  const { solution } = filesOf(id)
  writeFileSync(solution, `[\n${kept.clicks.map((click) => JSON.stringify(click)).join(',\n')}\n]\n`)
  tidy([solution])
  if (isDraft(id) || isVariant(id)) return
  const stats = readJson(STATS)
  const before = stats[id] ?? {}
  // Two games say less than the ten of an earlier measure, whose score stays.
  const score =
    sloppy.length || typeof before.sloppy !== 'number'
      ? { games: steady.length, steady: wins(steady), sloppy: sloppy.length ? wins(sloppy) : null }
      : {}
  stats[id] = { ...before, ...score, time: kept.time, pace: paceOf(kept) }
  writeFileSync(STATS, `${JSON.stringify(stats, null, 2)}\n`)
}

// Plays a mission, keeps a won game and writes what was learned in .playtest. `known` are games of the same mission already played.
export const measure = async (pool, id, { quick = false, untilLost = false, known = [] } = {}) => {
  const games = await playGames(
    quick ? QUICK : FULL,
    (hand, signal) =>
      known.find(({ seed, sloppy }) => seed === hand.seed && sloppy === hand.sloppy) ?? pool.play({ id, ...hand }, { signal }),
    { untilLost },
  )
  const [steady, sloppy] = [false, true].map((is) => games.filter((game) => game.sloppy === is))
  const calm = steady.filter((game) => verdictOf(game) === null).sort((a, b) => a.time - b.time)
  const kept = calm[Math.floor(calm.length / 2)]
  if (kept) keep(id, kept, steady, sloppy)
  const report = {
    id,
    won: !!kept,
    steady: `${wins(steady)}/${steady.length}`,
    sloppy: `${wins(sloppy)}/${sloppy.length}`,
    ...(kept ? { time: Math.round(kept.time), pace: Math.round(paceOf(kept) * 10) / 10 } : {}),
    games: games.map(({ clicks, ...game }) => ({ ...game, time: Math.round(game.time), verdict: verdictOf({ ...game, clicks }) })),
  }
  mkdirSync(REPORTS, { recursive: true })
  writeFileSync(fileOf(REPORTS, id), `${JSON.stringify(report, null, 2)}\n`)
  return { report, games }
}

// What to read of a report: its score, then each different way a game went wrong, explained.
export const summaryOf = ({ id, won, steady, sloppy, time, pace, games }) => {
  const score = `${id}: ${steady} steady, ${sloppy} sloppy${won ? `, ${time} s, ${pace} orders a minute` : ', never won calmly'}`
  const seen = new Map()
  for (const { verdict, why, diagnosis } of games) {
    if (!verdict) continue
    const key = diagnosis ? `${diagnosis.reason}/${diagnosis.step}` : verdict
    const same = seen.get(key)
    if (same) same.count++
    else seen.set(key, { count: 1, lines: why?.length ? why : [verdict] })
  }
  return [
    score,
    ...[...seen.values()].flatMap(({ count, lines }) => lines.map((line, i) => (i ? `      ${line}` : `    ${count}× ${line}`))),
  ].join('\n')
}
