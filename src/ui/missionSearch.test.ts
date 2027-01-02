import { describe, expect, it } from 'vitest'
import { missionById } from '../shared/mission/missions'
import { isOfAllKinds, matches, wordsOf } from './missionSearch'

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

describe('mission kinds', () => {
  it('keeps every mission while no kind is ticked', () => {
    expect(isOfAllKinds(bank, [])).toBe(true)
  })

  it('keeps a mission with objectives of all the ticked kinds', () => {
    expect(isOfAllKinds(bank, ['take'])).toBe(true)
    expect(isOfAllKinds(bank, ['escort'])).toBe(false)
    expect(isOfAllKinds(bank, ['escort', 'take'])).toBe(false)
    expect(isOfAllKinds(missionById('rome-ambassador')!, ['escort', 'take'])).toBe(true)
  })

  it('finds the assassinations, which the mission declares', () => {
    expect(isOfAllKinds(missionById('valkyrie')!, ['assassinate'])).toBe(true)
    expect(isOfAllKinds(bank, ['assassinate'])).toBe(false)
  })

  it('leaves out the optional objectives', () => {
    expect(isOfAllKinds(missionById('tin-mine')!, ['destroy'])).toBe(false)
  })
})
