import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { Plugin } from 'vite'

const TEMPLATE = new URL('./worker.js', import.meta.url)
// `version.json` tells which release is online: a copy would hide a newer one.
const NEVER_KEPT = ['version.json', 'sw.js']
// Too heavy to be loaded by everyone before the first game.
const ONLINE_ONLY = 'sounds/narration/'

export const filesToKeep = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .filter((file) => !NEVER_KEPT.includes(file) && !file.startsWith(ONLINE_ONLY))
    .sort()

export const workerFor = (dir: string, release: string): string => {
  const files = filesToKeep(dir)
  const hash = createHash('sha256')
  for (const file of files) hash.update(file).update(readFileSync(join(dir, file)))
  const version = `${release}-${hash.digest('hex').slice(0, 8)}`
  return readFileSync(TEMPLATE, 'utf8')
    .replace('__VERSION__', () => JSON.stringify(version))
    .replace('__FILES__', () => JSON.stringify(files))
}

// Written last, since it lists every file of the build.
export const serviceWorker = (release: string): Plugin => ({
  name: 'service-worker',
  apply: 'build',
  writeBundle: {
    order: 'post',
    sequential: true,
    handler({ dir }) {
      if (dir) writeFileSync(join(dir, 'sw.js'), workerFor(dir, release))
    },
  },
})
