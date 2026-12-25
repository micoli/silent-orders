export type Verdict = 'kept' | 'rejected'
export type Verdicts = Partial<Record<string, Verdict>>

const KEY = 'silent-orders/verdicts'

export const readVerdicts = (): Verdicts => JSON.parse(localStorage.getItem(KEY) ?? '{}')
export const keepVerdicts = (verdicts: Verdicts): void => localStorage.setItem(KEY, JSON.stringify(verdicts))
