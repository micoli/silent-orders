import { expect, it } from 'vitest'
import { withoutIntonation } from './intonation'
import { MISSIONS } from './missions'

it('leaves out the markers and nothing else', () => {
  expect(withoutIntonation('« — [Whispering, afraid.] Encore ?\n— [Dry.] Oui. [Louder.] Oui ! »\n\nFin.')).toBe(
    '« — Encore ?\n— Oui. Oui ! »\n\nFin.',
  )
})

it.each(MISSIONS)('closes every marker in $id', ({ briefing, context }) => {
  for (const text of [briefing?.fr, briefing?.en, context?.fr, context?.en]) expect(withoutIntonation(text ?? '')).not.toMatch(/[[\]]/)
})
