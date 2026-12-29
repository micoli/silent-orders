import { createHash } from 'node:crypto'

const sorted = (value) => {
  if (Array.isArray(value)) return value.map(sorted)
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, sorted(value[key])]),
  )
}

// Without rank and par, which rank.mjs rewrites after each build.
export const fingerprintOf = ({ rank: _, par: __, ...mission }) =>
  createHash('sha256')
    .update(JSON.stringify(sorted(mission)))
    .digest('hex')
    .slice(0, 16)

export const isHandEdited = (current, built, next) => {
  const now = fingerprintOf(current)
  return now !== built && now !== fingerprintOf(next)
}
