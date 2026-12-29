import { describe, expect, it } from 'vitest'
import { missionById } from '../shared/mission/missions'
import { matches, wordsOf } from './missionSearch'

const bank = missionById('bank')!

describe('mission search', () => {
  it.each(['agence du centre', 'CARTEL coffre', "l'agence", 'stagiaire'])('finds "%s" in the title, briefing or context', (query) => {
    expect(matches(bank, wordsOf(query), 'fr')).toBe(true)
  })

  it('ignores accents', () => {
    expect(matches(bank, wordsOf('telephone recompense salle des serveurs'), 'fr')).toBe(false)
    expect(matches(bank, wordsOf('enregistre'), 'fr')).toBe(true)
  })

  it('looks in the language of the player only', () => {
    expect(matches(bank, wordsOf('downtown'), 'fr')).toBe(false)
    expect(matches(bank, wordsOf('downtown'), 'en')).toBe(true)
  })

  it('leaves out the intonation marks, which are never shown', () => {
    expect(matches(bank, wordsOf('suspicious'), 'en')).toBe(false)
  })
})
