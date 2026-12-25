import { TITLE_AMBIENCE } from './ambience'
import { speaker } from './speaker'
import { SurroundingCalls } from './surroundingCalls'

const BEAT_SECONDS = 0.5
const HERE = { x: 0, y: 0, z: 0 }

// The night heard over the title. Returns how to stop it.
export const playTitleAmbience = (): (() => void) => {
  const calls = new SurroundingCalls(speaker, TITLE_AMBIENCE)
  const beat = setInterval(() => {
    speaker.listen({ ...HERE, forward: { x: 0, y: -1, z: 0 }, up: { x: 0, y: 0, z: 1 } })
    calls.advance(BEAT_SECONDS, HERE)
  }, BEAT_SECONDS * 1000)
  return () => {
    clearInterval(beat)
    speaker.silence()
  }
}
