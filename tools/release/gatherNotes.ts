// Run by the release job: gathers on a new release the notes of the pull requests merged since the previous one.
import { execFileSync } from 'node:child_process'
import { mergeNotes } from '../../src/releases/releaseNote.ts'
import { gh, publishOnRelease } from './github.ts'
import { notesOfPulls, type Pull } from './pullNotes.ts'

const [tag] = process.argv.slice(2)
const { GITHUB_REPOSITORY: repository, GITHUB_SHA: sha } = process.env
if (!tag || !repository || !sha) {
  console.error('Usage: GITHUB_REPOSITORY=<owner/repo> GITHUB_SHA=<sha> node tools/release/gatherNotes.ts <tag>')
  process.exit(1)
}

const lines = (output: string) => output.split('\n').filter(Boolean)

const tags = lines(gh('release', 'list', '--exclude-drafts', '--limit', '100', '--json', 'tagName', '--jq', '.[].tagName')).sort()
const previous = tags[tags.indexOf(tag) - 1]
const commits = previous
  ? lines(execFileSync('git', ['log', '--first-parent', '--format=%H', `${previous}..${sha}`], { encoding: 'utf8' }))
  : [sha]
const pulls = commits.flatMap((commit) =>
  lines(gh('api', `repos/${repository}/commits/${commit}/pulls`, '--jq', '.[] | select(.merged_at != null) | {number, body} | @json')).map(
    (line) => JSON.parse(line) as Pull,
  ),
)

const { notes, unreadable } = notesOfPulls(pulls)
for (const number of unreadable) console.warn(`::warning::The note of pull request ${number} cannot be read`)

const note = mergeNotes(notes)
if (note) publishOnRelease(tag, note)
console.log(note ? `${notes.length} note(s) gathered on ${tag}` : `No note to gather: ${tag} keeps its generated notes`)
