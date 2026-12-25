import { expect, test } from 'vitest'
import { withNote } from '../../src/releases/releaseNote.ts'
import { ADJECTIVES, NOUNS } from './operationNames.ts'
import { notesOfPulls } from './pullNotes.ts'
import { nextTag } from './tag.ts'

const NOW = new Date('2026-12-25T10:00:00Z')
const first = () => 0
const FIRST_NAME = `${ADJECTIVES[0]}-${NOUNS[0]}`

test('the releases of a day are numbered', () => {
  expect(nextTag([], NOW, first)).toBe(`2026.12.25.01-${FIRST_NAME}`)
  expect(nextTag(['2026.12.25.01-x-y', '2026.12.25.09-z-y', '2026.12.24.30-x-z'], NOW, first)).toBe(`2026.12.25.10-${FIRST_NAME}`)
})

test('a name is never used twice', () => {
  expect(nextTag([`2026.12.01.01-${FIRST_NAME}`], NOW, first)).toBe(`2026.12.25.01-${ADJECTIVES[0]}-${NOUNS[1]}`)
  expect(new Set(ADJECTIVES).size).toBe(ADJECTIVES.length)
  expect(new Set(NOUNS).size).toBe(NOUNS.length)
})

test('the notes of pull requests are read once each, and unreadable ones reported', () => {
  const note = { title: { en: 'A', fr: 'A' }, items: { en: ['x'], fr: ['x'] } }
  const noted = { number: 1, body: withNote('text', note) }
  const broken = { number: 2, body: '<!-- silent-orders-release-note\n{oops\n-->\n<!-- /silent-orders-release-note -->' }
  expect(notesOfPulls([noted, noted, broken, { number: 3, body: null }])).toEqual({ notes: [note], unreadable: [2] })
})
