import { expect, it } from 'vitest'
// @ts-expect-error a script without types
import { tryCandidates } from './steps/candidates.mjs'
// @ts-expect-error a script without types
import { playGames } from './steps/games.mjs'

const HANDS = [{ seed: 1 }, { seed: 2 }]

// The second game only ends when it is given up.
const play = async ({ seed }: { seed: number }, signal: AbortSignal) =>
  seed === 1 ? { won: false } : new Promise((settle) => signal.addEventListener('abort', () => settle(null)))

it('gives up the other games once one is lost', async () => {
  expect(await playGames(HANDS, play, { untilLost: true })).toEqual([{ seed: 1, won: false }])
})

it('plays every game otherwise', async () => {
  expect(await playGames(HANDS, async () => ({ won: false }))).toHaveLength(2)
})

const attemptsOf = async (candidates: string[]) => {
  const played: string[] = []
  await tryCandidates(
    candidates,
    (name: string) => name.startsWith('blocked'),
    async (name: string) => {
      played.push(name)
      return { ok: name === 'winner' }
    },
  )
  return played
}

it('does not play what is ruled out when another wins', async () => {
  expect(await attemptsOf(['blocked', 'winner'])).toEqual(['winner'])
})

it('plays what is ruled out when none wins', async () => {
  expect(await attemptsOf(['blocked', 'loser'])).toEqual(['loser', 'blocked'])
})
