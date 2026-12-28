import { describe, expect, it } from 'vitest'
import { abilityName, helpOf, texts } from '../i18n/texts'
import draft from '../shared/mission/drafts/deimos-yard.json'
import { missionById } from '../shared/mission/missions'
import { type MissionJson, missionSchema } from '../shared/mission/schema'
import { abilityIcon, ICON_PATHS } from './iconPaths'
import { orderReference } from './orderReference'

describe('the words of 2350', () => {
  it('cut the radio where the older eras gag', () => {
    expect(abilityName('gag', '2350')).toBe(texts.era2350.abilities.gag)
    expect(abilityName('gag', '1943')).toBe(texts.abilities.gag)
  })

  it('leave the help of the older eras alone', () => {
    for (const era of ['1943', 'cold-war', '2020s'] as const) expect(helpOf({ era })).toBe(texts.help)
  })

  it('tell of the vacuum in an airless mission only, and never of water', () => {
    const water = texts.help.at(-1)!
    const [dome, airless] = [helpOf({ era: '2350' }), helpOf({ era: '2350', airless: true })]
    expect([...dome, ...airless]).not.toContain(water)
    expect(airless).toEqual(expect.arrayContaining(texts.era2350.airless))
    expect(dome).not.toEqual(expect.arrayContaining(texts.era2350.airless))
  })
})

describe('the reference of a mission', () => {
  it('calls a draft a draft, and keeps the training yard as it was', () => {
    expect(orderReference(missionSchema.parse(draft as MissionJson))).toBe(texts.draft)
    expect(orderReference(missionById('training-yard')!)).toBe(texts.orderNumber(0))
  })
})

it('draws the abilities of 2350 apart from those they replace', () => {
  const pairs = [['railgun', 'snipe'], ['pulse', 'grenade'], ['hologram', 'uniform'], ['hologram', 'stone'], ['hack', 'disable']] as const // biome-ignore format: pairs
  for (const [now, before] of pairs) expect(ICON_PATHS[now]).not.toBe(ICON_PATHS[before])
})

it('draws the dragging out of 2350 without water', () => {
  expect(abilityIcon('drown', '2350')).toBe('dragOut')
  expect(ICON_PATHS.dragOut).not.toBe(ICON_PATHS.drown)
  for (const era of ['1943', 'cold-war', '2020s'] as const) expect(abilityIcon('drown', era)).toBe('drown')
  expect(abilityIcon('knife', '2350')).toBe('knife')
})
