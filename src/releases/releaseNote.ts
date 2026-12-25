import { z } from 'zod'

export const MAX_ITEMS = 6

const text = z.string().refine((value) => value.trim() !== '')
const items = z.array(text).min(1)

const mergedNoteSchema = z
  .object({ title: z.object({ en: text, fr: text }), items: z.object({ en: items, fr: items }) })
  .refine(({ items }) => items.en.length === items.fr.length)

export type ReleaseNote = z.infer<typeof mergedNoteSchema>

// A release that gathers several pull requests keeps all their items, hence no limit there.
export const parseNote = (value: unknown, maxItems = MAX_ITEMS): ReleaseNote | null => {
  const note = mergedNoteSchema.safeParse(value).data
  return note && note.items.en.length <= maxItems ? note : null
}

export const NOTE_START = '<!-- silent-orders-release-note'
const BLOCK = /<!-- silent-orders-release-note\r?\n([\s\S]*?)\r?\n-->[\s\S]*?<!-- \/silent-orders-release-note -->\s*/

export const noteIn = (body: string | null): ReleaseNote | null => {
  const json = body?.match(BLOCK)?.[1]
  if (json === undefined) return null
  try {
    return parseNote(JSON.parse(json), Number.POSITIVE_INFINITY)
  } catch {
    return null
  }
}

const readable = ({ title, items }: ReleaseNote) =>
  (['en', 'fr'] as const)
    .map((language) =>
      [`## ${language === 'en' ? '🇬🇧' : '🇫🇷'} ${title[language]}`, ...items[language].map((item) => `- ${item}`)].join('\n'),
    )
    .join('\n\n')

// The JSON hides in an HTML comment, which a double dash could close, followed by a copy for the readers of GitHub.
export const withNote = (body: string | null, note: ReleaseNote): string => {
  const rest = (body ?? '').replace(BLOCK, '').trim()
  const json = JSON.stringify(note).replaceAll('--', '-\\u002d')
  const block = `${NOTE_START}\n${json}\n-->\n${readable(note)}\n<!-- /silent-orders-release-note -->\n`
  return rest ? `${block}\n${rest}\n` : block
}

// The title of the newest note, then the items of all of them, a repeated one once.
export const mergeNotes = (newestFirst: readonly ReleaseNote[]): ReleaseNote | null => {
  const [newest] = newestFirst
  if (!newest) return null
  const frenchOf = new Map<string, string>()
  for (const { items } of newestFirst) {
    items.en.forEach((item, i) => {
      if (!frenchOf.has(item)) frenchOf.set(item, items.fr[i]!)
    })
  }
  return { title: newest.title, items: { en: [...frenchOf.keys()], fr: [...frenchOf.values()] } }
}

const STARTS_WITH_EMOJI = /^\p{Extended_Pictographic}/u

export const styleProblems = ({ title, items }: ReleaseNote): string[] =>
  (['en', 'fr'] as const).flatMap((language) => [
    ...(STARTS_WITH_EMOJI.test(title[language]) ? [] : [`${language} title: start with an emoji`]),
    ...items[language].flatMap((item, i) => [
      ...(STARTS_WITH_EMOJI.test(item) ? [] : [`${language} item ${i + 1}: start with an emoji`]),
      ...(item.includes('**') ? [] : [`${language} item ${i + 1}: put the key words in **bold**`]),
    ]),
  ])
