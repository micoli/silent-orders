import type { GuardSituation } from './catalog'
import type { TalkLevel } from './settings'

// Seconds between two guards who speak; a cry only waits for the one before it to be over.
export const TALK_GAP = 6
export const SHOUT_GAP = 1.5
// Seconds before the same guard says the same kind of thing again.
export const REPEAT_GAP = 25

// What tells the player something, unlike small talk.
const TELLING: GuardSituation[] = ['puzzled', 'shout']

// Keeps the guards from talking all the time, above all those who hesitate between two states.
export class GuardTalkPace {
  private last = Number.NEGATIVE_INFINITY
  private readonly said = new Map<string, number>()

  allows(guard: number, situation: GuardSituation, now: number, level: TalkLevel): boolean {
    if (level === 'none' || (level === 'little' && !TELLING.includes(situation))) return false
    const key = `${guard}-${situation}`
    if (now - this.last < (situation === 'shout' ? SHOUT_GAP : TALK_GAP)) return false
    if (now - (this.said.get(key) ?? Number.NEGATIVE_INFINITY) < REPEAT_GAP) return false
    this.last = now
    this.said.set(key, now)
    return true
  }
}
