import { expect, test } from 'vitest'
import { fetchNotes } from './publishedNotes'
import { type ReleaseNote, withNote } from './releaseNote'

const NOTE: ReleaseNote = { title: { en: 'A', fr: 'A' }, items: { en: ['x'], fr: ['x'] } }
const release = (tag_name: string, body: string | null) => ({ tag_name, published_at: '2026-12-25T10:00:00Z', body })
const answering = (data: unknown, ok = true) => (async () => ({ ok, json: async () => data })) as unknown as typeof fetch

test('notes come newest first, without the releases that have none or are not loaded yet', async () => {
  const noted = withNote(null, NOTE)
  const releases = [
    release('2026.12.25.01-a-b', noted),
    release('2026.12.27.01-g-h', noted),
    release('2026.12.26.01-e-f', noted),
    release('2026.12.25.02-c-d', null),
  ]
  const notes = await fetchNotes('2026.12.26.01-e-f', answering(releases))
  expect(notes.map(({ tag }) => tag)).toEqual(['2026.12.26.01-e-f', '2026.12.25.01-a-b'])
})

test('there are no notes when GitHub refuses, fails or answers something else', async () => {
  expect(await fetchNotes('dev', answering([], false))).toEqual([])
  expect(await fetchNotes('dev', answering({ message: 'oops' }))).toEqual([])
  expect(await fetchNotes('dev', () => Promise.reject(new Error('offline')))).toEqual([])
})
