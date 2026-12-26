import { useEffect } from 'react'
import type { Play } from '../game/play'

// What a tap on the map does while a panel leaves it in sight, null when it gives orders as usual.
export const useTapAside = (play: Play, onTapAside: (() => void) | null) =>
  useEffect(() => {
    play.onTapAside = onTapAside
    return () => {
      play.onTapAside = null
    }
  })
