// Plays every hand at once. With `untilLost`, the first game lost stops the others, which are left out.
export const playGames = async (hands, play, { untilLost = false } = {}) => {
  const lost = new AbortController()
  const games = await Promise.all(
    hands.map(async (hand) => {
      const result = await play(hand, lost.signal)
      if (!result) return null
      if (untilLost && !result.won) lost.abort()
      return { ...hand, ...result }
    }),
  )
  return games.filter(Boolean)
}
