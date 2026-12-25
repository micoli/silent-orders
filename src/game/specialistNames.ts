import { texts } from '../i18n/texts'
import { SPECIALISTS, type SpecialistKind } from '../shared/mission/schema'

export const SPECIALIST_NAME_LENGTH = 16

type GivenNames = Partial<Record<SpecialistKind, string>>
export type SpecialistNames = Record<SpecialistKind, string>

const KEY = 'silent-orders/specialist-names'

const cleanName = (name: unknown): string => (typeof name === 'string' ? name.trim().slice(0, SPECIALIST_NAME_LENGTH) : '')

export const readNames = (kept: string | null): GivenNames => {
  try {
    const names = JSON.parse(kept ?? '{}') ?? {}
    return Object.fromEntries(SPECIALISTS.map((kind) => [kind, cleanName(names[kind])]).filter(([, name]) => name))
  } catch {
    return {}
  }
}

const load = (): GivenNames => {
  try {
    return readNames(localStorage.getItem(KEY))
  } catch {
    return {}
  }
}

const listeners = new Set<() => void>()
let current: SpecialistNames | null = null

export const specialistNames = (): SpecialistNames => (current ??= { ...texts.specialists, ...load() })

export const onSpecialistNames = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// An empty name gives the usual one back.
export const renameSpecialist = (kind: SpecialistKind, name: string): void => {
  const chosen = cleanName(name) || texts.specialists[kind]
  current = { ...specialistNames(), [kind]: chosen }
  // Usual names are left out, so that they still follow the language.
  const given = Object.fromEntries(
    SPECIALISTS.map((each) => [each, current![each]]).filter(([each, given]) => given !== texts.specialists[each as SpecialistKind]),
  )
  try {
    localStorage.setItem(KEY, JSON.stringify(given))
  } catch {
    // Still applied until the game is closed.
  }
  for (const listener of listeners) listener()
}
