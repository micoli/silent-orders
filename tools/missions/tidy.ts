import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const REPO = resolve(import.meta.dirname, '../..')

export const tidy = (files: string[]) => {
  if (files.length) execFileSync(resolve(REPO, 'node_modules/.bin/biome'), ['format', '--write', ...files], { cwd: REPO, stdio: 'ignore' })
}
