import { TAG } from '../../src/releases/release.ts'
import { ADJECTIVES, NOUNS } from './operationNames.ts'

const NAMES = ADJECTIVES.flatMap((adjective) => NOUNS.map((noun) => `${adjective}-${noun}`))

export const nextTag = (tags: readonly string[], now: Date, pick: (count: number) => number): string => {
  const past = tags.flatMap((tag) => {
    const [, day, rank, name] = TAG.exec(tag) ?? []
    return day ? [{ day, rank: Number(rank), name }] : []
  })
  const day = now.toISOString().slice(0, 10).replaceAll('-', '.')
  const rank = Math.max(0, ...past.filter((release) => release.day === day).map((release) => release.rank)) + 1
  const used = new Set(past.map(({ name }) => name))
  const free = NAMES.filter((name) => !used.has(name))
  return `${day}.${String(rank).padStart(2, '0')}-${free[pick(free.length)]}`
}
