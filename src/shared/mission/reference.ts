import { LANGUAGES, type ReferenceJson } from './schema'

type Language = (typeof LANGUAGES)[number]

// The article in the language of the player, else in the other one.
export const articleFor = (article: ReferenceJson['article'], language: Language) => {
  const titles: Partial<Record<Language, string>> = article
  const written = titles[language] ? language : LANGUAGES.find((other) => titles[other])!
  const title = titles[written]!
  return {
    title,
    language: written,
    url: `https://${written}.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}`,
  }
}
