import { expect, it } from 'vitest'
import { articleFor } from './reference'

it('links to the article in the language of the player', () => {
  const article = { fr: 'Opération Albumen', en: 'Operation Albumen' }
  expect(articleFor(article, 'fr').url).toBe('https://fr.wikipedia.org/wiki/Op%C3%A9ration_Albumen')
  expect(articleFor(article, 'en').url).toBe('https://en.wikipedia.org/wiki/Operation_Albumen')
})

it('falls back on the other language and tells which', () => {
  expect(articleFor({ en: '84 Avenue Foch' }, 'fr')).toMatchObject({ title: '84 Avenue Foch', language: 'en' })
  expect(articleFor({ fr: 'Libération de la Corse' }, 'en')).toMatchObject({ language: 'fr' })
})
