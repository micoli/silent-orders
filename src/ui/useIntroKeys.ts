import { useEffect } from 'react'
import type { Play } from '../game/play'

const NEXT = ['Enter', ' ', 'ArrowRight']

export const useIntroKeys = (play: Play) =>
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'Escape') return play.skipIntro()
      if (!NEXT.includes(event.key)) return
      // A focused button already answers these keys.
      if (event.key !== 'ArrowRight' && event.target instanceof HTMLButtonElement) return
      event.preventDefault()
      play.nextShot()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [play])
