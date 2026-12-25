import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type ReleaseNote, withNote } from '../../src/releases/releaseNote.ts'

export const gh = (...args: string[]): string => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })

const written = (name: string, content: string): string => {
  const path = join(mkdtempSync(join(tmpdir(), 'release-note-')), name)
  writeFileSync(path, content)
  return path
}

export const publishOnRelease = (tag: string, note: ReleaseNote): void => {
  const body = gh('release', 'view', tag, '--json', 'body', '--jq', '.body')
  gh('release', 'edit', tag, '--notes-file', written('body.md', withNote(body, note)))
  gh('release', 'upload', tag, written('release-note.json', `${JSON.stringify(note, null, 2)}\n`), '--clobber')
}

export const publishOnPull = (pull: string, note: ReleaseNote): void => {
  const body = gh('pr', 'view', pull, '--json', 'body', '--jq', '.body')
  gh('pr', 'edit', pull, '--body-file', written('body.md', withNote(body, note)))
}
