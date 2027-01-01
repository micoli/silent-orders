import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'vite'

export const REPO = resolve(import.meta.dirname, '../..')
export const MISSIONS = join(REPO, 'src/shared/mission/missions')
export const WALKTHROUGHS = join(REPO, 'src/playtest/walkthroughs')
export const SOLUTIONS = join(REPO, 'src/playtest/solutions')
export const DEFINITIONS = join(import.meta.dirname, 'definitions')
export const VARIANTS = join(REPO, 'src/shared/mission/variants')
export const VARIANT_WALKTHROUGHS = join(REPO, 'src/playtest/variants/walkthroughs')
export const VARIANT_SOLUTIONS = join(REPO, 'src/playtest/variants/solutions')
// Missions being tried out, which the game does not show: kept apart, with no rank nor stats.
export const DRAFTS = join(REPO, 'src/shared/mission/drafts')
export const DRAFT_WALKTHROUGHS = join(REPO, 'src/playtest/drafts/walkthroughs')
export const DRAFT_SOLUTIONS = join(REPO, 'src/playtest/drafts/solutions')
// What the last games of each mission taught, for whoever writes it. Not committed.
export const REPORTS = join(REPO, '.playtest')
export const STATS = join(import.meta.dirname, 'stats.json')
// What each mission was when last built, to tell the ones changed by hand since.
export const BUILT = join(import.meta.dirname, 'built.json')

const MODULES = ['mission/compile', 'mission/check', 'mission/schema', 'mission/format', 'mission/catalog', 'mission/variant'].map(
  (name) => `/src/shared/${name}.ts`,
)

const PLAYTEST = ['player', 'rush', 'routes', 'forecast', 'diagnosis', 'review', 'precheck'].map((name) => `/src/playtest/${name}.ts`)

export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))
export const fileOf = (folder, id) => join(folder, `${id}.json`)
export const isDraft = (id) => !existsSync(fileOf(MISSIONS, id)) && existsSync(fileOf(DRAFTS, id))
export const isVariant = (id) => id.endsWith('-evolved')
export const filesOf = (id) =>
  isVariant(id)
    ? { walkthrough: fileOf(VARIANT_WALKTHROUGHS, id), solution: fileOf(VARIANT_SOLUTIONS, id) }
    : isDraft(id)
      ? { mission: fileOf(DRAFTS, id), walkthrough: fileOf(DRAFT_WALKTHROUGHS, id), solution: fileOf(DRAFT_SOLUTIONS, id) }
      : { mission: fileOf(MISSIONS, id), walkthrough: fileOf(WALKTHROUGHS, id), solution: fileOf(SOLUTIONS, id) }

export const tidy = (files) => {
  if (files.length) execFileSync(join(REPO, 'node_modules/.bin/biome'), ['format', '--write', ...files], { cwd: REPO, stdio: 'ignore' })
}

const ENTRY = 'virtual:game'

// One object holding everything the modules export, as the tools use them.
const entryOf = (paths) => ({
  name: 'game-entry',
  resolveId: (id) => (id === ENTRY ? `\0${ENTRY}` : null),
  load: (id) => {
    if (id !== `\0${ENTRY}`) return null
    const imports = paths.map((path, i) => `import * as m${i} from '${path}'`)
    return [...imports, `export const game = Object.assign({}, ${paths.map((_, i) => `m${i}`)})`].join('\n')
  },
})

// The game's own modules, bundled: a game is computed faster than through Vite's module loader.
export const loadGame = async () => {
  const { output } = await build({
    root: REPO,
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    plugins: [entryOf([...MODULES, ...PLAYTEST].map((path) => join(REPO, path)))],
    ssr: { noExternal: true },
    build: { ssr: true, write: false, minify: false, rolldownOptions: { input: ENTRY } },
  })
  const { game } = await import(`data:text/javascript;base64,${Buffer.from(output[0].code).toString('base64')}`)
  return { game, close: () => {} }
}
