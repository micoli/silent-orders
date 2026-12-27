import narrations from './narrations.json'

// The hashes of the text and of the voice, which end the name of each file.
const HASHES: Record<string, string> = narrations

export type NarratedPart = 'briefing' | 'context'

export const narrationFile = (name: string, hashes: string): string => `sounds/narration/${name}-${hashes}.mp3`

// Null as long as nobody has read this text aloud.
export const narrationOf = (mission: string, part: NarratedPart, language: 'fr' | 'en'): string | null => {
  const name = `${mission}-${part}-${language}`
  const hashes = HASHES[name]
  return hashes ? narrationFile(name, hashes) : null
}

let playing: HTMLAudioElement | null = null

// One voice at a time.
export const takeTheFloor = (audio: HTMLAudioElement): void => {
  if (playing !== audio) playing?.pause()
  playing = audio
}
