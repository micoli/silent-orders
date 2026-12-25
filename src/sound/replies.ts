import type { Situation } from './catalog'
import type { TalkLevel } from './settings'

// Seconds between two replies.
export const REPLY_GAP = { little: 20, all: 4 }
// Always said, whatever was said just before.
const PRESSING: Situation[] = ['refuse', 'hurt', 'down', 'done']

// Keeps the specialists from answering every single tap.
export class ReplyPace {
  private last = Number.NEGATIVE_INFINITY

  allows(situation: Situation, now: number, level: TalkLevel): boolean {
    if (level === 'none') return false
    if (!PRESSING.includes(situation) && now - this.last < REPLY_GAP[level]) return false
    this.last = now
    return true
  }
}
