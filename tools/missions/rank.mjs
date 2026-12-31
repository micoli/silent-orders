// Ranks all missions by difficulty from stats.json into ranking.json, sets the time of the fast medal and writes the table of docs/playtest.md.
//   npm run missions:rank
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { watchersOf } from '../../src/shared/mission/watch.ts'
import { MISSIONS, REPO, readJson, STATS, tidy } from './game.mjs'
import { scoreOf } from './score.mjs'

const REPORT = join(REPO, 'docs/playtest.md')
const RANKING = join(REPO, 'src/shared/mission/ranking.json')
const stats = readJson(STATS)

const missions = readdirSync(MISSIONS).map((name) => {
  const file = join(MISSIONS, name)
  const text = readFileSync(file, 'utf8')
  const json = JSON.parse(text)
  const played = stats[json.id]
  if (!played) throw new Error(`${json.id} was never played: npm run playtest -- ${json.id}`)
  const guards = watchersOf(json).length
  return { file, text, json, played, guards, score: scoreOf(json, played) }
})

// The first missions keep their order among themselves. The training grounds, of order 0, are not ranked.
let least = 0
for (const mission of missions.filter(({ played }) => played.order > 0).sort((a, b) => a.played.order - b.played.order))
  least = mission.score = Math.max(mission.score, least + 0.001)
missions.sort((a, b) => a.score - b.score)

const isTraining = ({ played }) => played.order === 0
const trainings = missions.filter(isTraining)
const ranked = missions.filter((mission) => !isTraining(mission))
const idsOf = (list) => list.map(({ json }) => json.id)
writeFileSync(RANKING, `${JSON.stringify({ trainings: idsOf(trainings), ranked: idsOf(ranked) }, null, 2)}\n`)
tidy([RANKING])

missions.forEach(({ file, text, json, played }) => {
  const par = played.order === undefined ? Math.max(120, Math.ceil((played.time * 1.6) / 30) * 30) : json.par
  writeFileSync(file, text.replace(/"par": \d+/, `"par": ${par}`))
})

const clock = (time) => `${Math.floor(Math.round(time) / 60)}:${String(Math.round(time) % 60).padStart(2, '0')}`
const rows = [...trainings, ...ranked].map(({ json, played, guards }) => {
  const { steady, games, sloppy, time, pace } = played
  const cells = [json.name.en, json.era, guards, json.objectives.length, `${steady}/${games}`, sloppy === null ? '–' : `${sloppy}/6`, clock(time), pace.toFixed(1)] // biome-ignore format: a row
  return `| ${cells.join(' | ')} |`
})
const lines = readFileSync(REPORT, 'utf8').split('\n')
const start = lines.findIndex((line) => line.startsWith('|---')) + 1
const end = lines.findLastIndex((line) => line.startsWith('| ')) + 1
writeFileSync(REPORT, [...lines.slice(0, start), ...rows, ...lines.slice(end)].join('\n'))
console.log(`${missions.length} missions ranked`)
