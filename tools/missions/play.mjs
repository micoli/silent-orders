// Plays missions like one person would, keeps a won game of each and measures how forgiving they are.
//   npm run playtest -- mill embassy          only these, all missions without a name
//   npm run playtest -- --quick mill          two games instead of ten
//   WORKERS=4 npm run playtest                four games at once instead of two
import { readdirSync, writeFileSync } from 'node:fs'
import { fileOf, readJson, SOLUTIONS, STATS, tidy, WALKTHROUGHS } from './game.mjs'
import { openPool } from './pool.mjs'

const CALM_PACE = 28

const words = process.argv.slice(2)
const quick = words.includes('--quick')
const asked = words.filter((word) => !word.startsWith('--'))
const ids = asked.length ? asked : readdirSync(WALKTHROUGHS).map((file) => file.replace('.json', ''))
const seeds = quick ? { steady: [1, 2], sloppy: [] } : { steady: [1, 2, 3, 4], sloppy: [100, 101, 102, 103, 104, 105] }

const pool = openPool()
const wins = (games) => games.filter(({ won }) => won).length
const paceOf = ({ clicks, time }) => (clicks.length / time) * 60

const measure = async (id) => {
  const [steady, sloppy] = await Promise.all([
    Promise.all(seeds.steady.map((seed) => pool.play({ id, seed }))),
    Promise.all(seeds.sloppy.map((seed) => pool.play({ id, seed, sloppy: true }))),
  ])
  const quiet = steady.filter(({ won, alarms }) => won && !alarms).sort((a, b) => a.time - b.time)
  const calm = quiet.filter((game) => paceOf(game) < CALM_PACE)
  const kept = calm[Math.floor(calm.length / 2)]
  const why = [...steady, ...sloppy].flatMap(({ stuck, alarms }) => (stuck ? [`    ${stuck}`] : alarms ? ['    won with an alarm'] : []))
  if (!kept) {
    process.exitCode = 1
    return [`${id}: never won calmly`, ...why].join('\n')
  }
  writeFileSync(fileOf(SOLUTIONS, id), `[\n${kept.clicks.map((click) => JSON.stringify(click)).join(',\n')}\n]\n`)
  tidy([fileOf(SOLUTIONS, id)])
  const stats = readJson(STATS)
  stats[id] = {
    ...(stats[id]?.order === undefined ? {} : { order: stats[id].order }),
    games: steady.length,
    steady: wins(steady),
    sloppy: sloppy.length ? wins(sloppy) : null,
    time: kept.time,
    pace: paceOf(kept),
  }
  writeFileSync(STATS, `${JSON.stringify(stats, null, 2)}\n`)
  const score = `${wins(steady)}/${steady.length} steady, ${wins(sloppy)}/${sloppy.length} sloppy`
  return [`${id}: ${score}, ${Math.round(kept.time)} s, ${paceOf(kept).toFixed(1)} orders a minute`, ...why].join('\n')
}

await Promise.all(ids.map(async (id) => console.log(await measure(id))))
pool.close()
