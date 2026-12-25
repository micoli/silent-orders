import { expect, test } from 'vitest'
import { mergeNotes, noteIn, parseNote, type ReleaseNote, styleProblems, withNote } from './releaseNote'

const note = (...items: string[]): ReleaseNote => ({
  title: { en: `T ${items[0]}`, fr: `t ${items[0]}` },
  items: { en: items, fr: items.map((item) => `fr ${item}`) },
})

test('a note needs both languages, as many items in each and no more than six', () => {
  expect(parseNote(note('a'))).toEqual(note('a'))
  expect(parseNote({ ...note('a'), title: { en: 'a', fr: ' ' } })).toBeNull()
  expect(parseNote({ ...note('a'), items: { en: ['a', 'b'], fr: ['a'] } })).toBeNull()
  expect(parseNote({ ...note('a'), items: { en: [], fr: [] } })).toBeNull()
  expect(parseNote(note(...'abcdefg'))).toBeNull()
})

test('a note is read back from a body, whatever it holds', () => {
  const long = note(...'abcdefgh', 'a -- b --> c')
  const body = withNote("## What's Changed", long)
  expect(noteIn(body)).toEqual(long)
  expect(noteIn(body.replaceAll('\n', '\r\n'))).toEqual(long)
  expect(body).toContain("## What's Changed")
})

test('a new note replaces the previous one and keeps the rest', () => {
  const body = withNote(withNote('rest', note('old')), note('new'))
  expect(noteIn(body)).toEqual(note('new'))
  expect(body).not.toContain('old')
  expect(body).toContain('rest')
})

test('a body without a readable note has none', () => {
  expect(noteIn(null)).toBeNull()
  expect(noteIn('text')).toBeNull()
  expect(noteIn('<!-- silent-orders-release-note\n{oops\n-->\n<!-- /silent-orders-release-note -->')).toBeNull()
})

test('merged notes keep the newest title and every item once', () => {
  expect(mergeNotes([])).toBeNull()
  expect(mergeNotes([note('b', 'c'), note('a', 'c')])).toEqual({ ...note('b', 'c', 'a') })
})

test('the style asks for emojis and bold words', () => {
  expect(styleProblems(note('a'))).toHaveLength(6)
  const item = ['🔦 **Light**']
  expect(styleProblems({ title: { en: '🔦 A', fr: '🔦 A' }, items: { en: item, fr: item } })).toEqual([])
})
