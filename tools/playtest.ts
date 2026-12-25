// Plays the missions like one person would, keeps a won game of each and measures how forgiving they are.
//   npm run playtest                  all missions
//   npm run playtest -- mill embassy  only these
import { execFile } from 'node:child_process'
import { readdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { promisify } from 'node:util'
import { createServer } from 'vite'
import type * as Player from '../src/playtest/player.ts'
import type * as Recorded from '../src/playtest/recorded.ts'
import type * as Compile from '../src/shared/mission/compile.ts'
import type * as Missions from '../src/shared/mission/missions.ts'

const SLOPPY_GAMES = 6
const ATTEMPTS = 4
const CALM_PACE = 28

interface Game {
  won: boolean
  time: number
  clicks: Player.Click[]
  alarms: number
  stuck: string | null
}

const playOne = async (id: string, seed: number, sloppy: boolean): Promise<Game> => {
  const server = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, logLevel: 'error' }) // biome-ignore format: options
  const { compile } = (await server.ssrLoadModule('/src/shared/mission/compile.ts')) as typeof Compile
  const { missionById } = (await server.ssrLoadModule('/src/shared/mission/missions.ts')) as typeof Missions
  const { playThrough, SLOPPY, STEADY } = (await server.ssrLoadModule('/src/playtest/player.ts')) as typeof Player
  const { WALKTHROUGHS } = (await server.ssrLoadModule('/src/playtest/recorded.ts')) as typeof Recorded
  const { world, clicks, stuck } = playThrough(compile(missionById(id)!), WALKTHROUGHS.get(id)!, sloppy ? SLOPPY : STEADY, seed)
  await server.close()
  return { won: world.outcome === 'won', time: world.time, clicks, alarms: world.alarms, stuck }
}

const [mode, ...rest] = process.argv.slice(2)
if (mode === '--one') {
  const [id, seed, sloppy] = rest
  process.stdout.write(JSON.stringify(await playOne(id!, Number(seed), sloppy === 'sloppy')))
  process.exit(0)
}

const run = promisify(execFile)
const waiting: (() => void)[] = []
let free = Math.max(1, availableParallelism() - 2)
// Each game has a process of its own, as many at once as the computer takes with ease.
const play = async (id: string, seed: number, sloppy: boolean): Promise<Game> => {
  if (free > 0) free--
  else await new Promise<void>((resolve) => waiting.push(resolve))
  try {
    const args = [import.meta.filename, '--one', id, String(seed), sloppy ? 'sloppy' : 'steady']
    return JSON.parse((await run(process.execPath, args, { maxBuffer: 1e8 })).stdout)
  } finally {
    const next = waiting.shift()
    if (next) next()
    else free++
  }
}

const asked = process.argv.slice(2)
const ids = asked.length ? asked : readdirSync('src/playtest/walkthroughs').map((file) => file.replace('.json', ''))

const measure = async (id: string): Promise<string> => {
  const steady = await Promise.all(Array.from({ length: ATTEMPTS }, (_, i) => play(id, i + 1, false)))
  const sloppy = await Promise.all(Array.from({ length: SLOPPY_GAMES }, (_, i) => play(id, i + 100, true)))
  const quiet = steady.filter(({ won, alarms }) => won && !alarms).sort((a, b) => a.time - b.time)
  const calm = quiet.filter(({ clicks, time }) => (clicks.length / time) * 60 < CALM_PACE)
  const kept = calm[Math.floor(calm.length / 2)]
  if (!kept) return `${id}: never won. ${steady.map(({ stuck }) => stuck).join(' | ')}`
  writeFileSync(`src/playtest/solutions/${id}.json`, `[\n${kept.clicks.map((click) => JSON.stringify(click)).join(',\n')}\n]\n`)
  const pace = (kept.clicks.length / kept.time) * 60
  const wins = `${steady.filter(({ won }) => won).length}/${ATTEMPTS} steady, ${sloppy.filter(({ won }) => won).length}/${SLOPPY_GAMES} sloppy`
  const why = [...steady, ...sloppy].flatMap(({ stuck }) => (stuck ? [stuck] : []))
  return [`${id}: ${wins}, ${Math.round(kept.time)} s, ${kept.clicks.length} orders, ${pace.toFixed(1)} a minute`, ...why.map((line) => `    ${line}`)].join('\n') // biome-ignore format: a report
}

await Promise.all(ids.map(async (id) => console.log(await measure(id))))
