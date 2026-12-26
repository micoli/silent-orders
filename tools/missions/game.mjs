import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'

export const REPO = resolve(import.meta.dirname, '../..')
export const MISSIONS = join(REPO, 'src/shared/mission/missions')
export const WALKTHROUGHS = join(REPO, 'src/playtest/walkthroughs')
export const SOLUTIONS = join(REPO, 'src/playtest/solutions')
export const DEFINITIONS = join(import.meta.dirname, 'definitions')
// What the last games of each mission taught, for whoever writes it. Not committed.
export const REPORTS = join(REPO, '.playtest')
export const STATS = join(import.meta.dirname, 'stats.json')

const MODULES = ['mission/compile', 'mission/check', 'mission/schema', 'mission/format', 'mission/catalog'].map(
  (name) => `/src/shared/${name}.ts`,
)

const PLAYTEST = ['player', 'rush', 'routes', 'forecast', 'diagnosis', 'review'].map((name) => `/src/playtest/${name}.ts`)

export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))
export const fileOf = (folder, id) => join(folder, `${id}.json`)

export const tidy = (files) => {
  if (files.length) execFileSync(join(REPO, 'node_modules/.bin/biome'), ['format', '--write', ...files], { cwd: REPO, stdio: 'ignore' })
}

// The game's own modules, which Vite resolves.
export const loadGame = async () => {
  const server = await createServer({
    root: REPO,
    configFile: false,
    server: { middlewareMode: true, ws: false, watch: null },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
    logLevel: 'error',
  })
  const modules = await Promise.all([...MODULES, ...PLAYTEST].map((path) => server.ssrLoadModule(path)))
  return { game: Object.assign({}, ...modules), close: () => server.close() }
}
