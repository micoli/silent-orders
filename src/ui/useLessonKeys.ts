import { useEffect } from 'react'
import type { Play } from '../game/play'

export const useLessonKeys = (play: Play, onLeave: () => void) =>
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'Escape') return onLeave()
      if (event.key === 'ArrowRight') return play.skip()
      if (event.key.toLowerCase() !== 'p') return
      if (play.getState().paused) play.resume()
      else play.pause()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [play, onLeave])
