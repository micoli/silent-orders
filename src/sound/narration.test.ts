import { createHash } from 'node:crypto'
import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { missionById } from '../shared/mission/missions'
import { narrationFile, narrationOf } from './narration'
import narrations from './narrations.json'

const PUBLIC = `${import.meta.dirname}/../../public`

const textOf = (name: string): string | undefined => {
  const [, id, part, language] = name.match(/^(.+)-(briefing|context)-(fr|en)$/)!
  return missionById(id!)?.[part as 'briefing' | 'context']?.[language as 'fr' | 'en']
}

describe('the narrations', () => {
  it('lists the committed files, no more and no less', () => {
    const files = readdirSync(`${PUBLIC}/sounds/narration`).map((file) => `sounds/narration/${file}`)
    expect(
      Object.entries(narrations)
        .map(([name, hashes]) => narrationFile(name, hashes))
        .toSorted(),
    ).toEqual(files.toSorted())
  })

  it('reads the texts as they are now, else `npm run narration` is due', () => {
    const outdated = Object.entries(narrations).filter(([name, hashes]) => {
      const text = textOf(name)
      return !text || createHash('sha256').update(text).digest('hex').slice(0, 8) !== hashes.split('-')[0]
    })
    expect(outdated.map(([name]) => name)).toEqual([])
  })

  it('speaks only the languages each mission asks for', () => {
    const unwanted = Object.keys(narrations).filter((name) => {
      const [, id, language] = name.match(/^(.+)-(?:briefing|context)-(fr|en)$/)!
      return missionById(id!)?.narration?.includes(language as 'fr' | 'en') === false
    })
    expect(unwanted).toEqual([])
  })

  it('has none for an unknown mission', () => {
    expect(narrationOf('nowhere', 'briefing', 'fr')).toBeNull()
  })
})
