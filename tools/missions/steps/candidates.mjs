// Tries the candidates of one round of tuning. Those ruled out without playing are only played when none of the others wins,
// to know how far they get. Keeps the order of the candidates.
export const tryCandidates = async (candidates, isRuledOut, attempt) => {
  const ruledOut = candidates.map(isRuledOut)
  const tries = new Array(candidates.length)
  const run = (wanted) =>
    Promise.all(
      candidates.map(async (candidate, i) => {
        if (ruledOut[i] === wanted) tries[i] = await attempt(candidate)
      }),
    )
  await run(false)
  if (!tries.some((each) => each?.ok)) await run(true)
  return tries.filter(Boolean)
}
