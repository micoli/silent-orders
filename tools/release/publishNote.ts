// Publishes the note of a pull request, or of a release already deployed.
//   node tools/release/publishNote.ts pull <number> <note.json>
//   node tools/release/publishNote.ts release <tag> <note.json>
import { readFileSync } from 'node:fs'
import { MAX_ITEMS, parseNote, styleProblems } from '../../src/releases/releaseNote.ts'
import { publishOnPull, publishOnRelease } from './github.ts'

const publishers = { pull: publishOnPull, release: publishOnRelease }

const [kind, target, path] = process.argv.slice(2)
if ((kind !== 'pull' && kind !== 'release') || !target || !path) {
  console.error('Usage: node tools/release/publishNote.ts pull|release <number or tag> <note.json>')
  process.exit(1)
}

const note = parseNote(JSON.parse(readFileSync(path, 'utf8')))
if (!note) {
  console.error(`A note needs a title and 1 to ${MAX_ITEMS} items in "en" and "fr", as many in each.`)
  process.exit(1)
}

for (const problem of styleProblems(note)) console.warn(`Style: ${problem}`)
publishers[kind](target, note)
console.log(`Note published on ${kind} ${target}`)
