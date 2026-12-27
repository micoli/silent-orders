import { useEffect } from 'react'
import { language } from '../i18n/texts'
import { narrationOf, takeTheFloor } from '../sound/narration'
import { soundSettings } from '../sound/settings'

// Reads the briefing over the introduction, when there is a recording of it.
export const useIntroVoice = (mission: string) =>
  useEffect(() => {
    const file = narrationOf(mission, 'briefing', language)
    const { muted, volumes } = soundSettings()
    if (!file || muted) return
    const audio = new Audio(import.meta.env.BASE_URL + file)
    audio.volume = volumes.voices
    const play = () => {
      takeTheFloor(audio)
      // Offline, or before the player touched anything, the text on the screen is enough.
      audio.play().catch(() => {})
    }
    // The film stands still while the game is hidden.
    const follow = () => {
      if (document.hidden) return audio.pause()
      if (!audio.ended) play()
    }
    follow()
    document.addEventListener('visibilitychange', follow)
    return () => {
      document.removeEventListener('visibilitychange', follow)
      audio.pause()
      audio.removeAttribute('src')
    }
  }, [mission])
