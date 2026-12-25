import { useEffect } from 'react'
import type { Play } from '../game/play'

export const useShortcuts = (play: Play) =>
  useEffect(() => {
    const actions: Record<string, () => void> = {
      c: () => play.toggleCrawl(),
      v: () => play.toggleSight(),
      b: () => play.toggleCones(),
      k: () => play.use('knife'),
      t: () => play.use('stun'),
      g: () => play.use('carry'),
      r: () => play.use('revive'),
      p: () => (play.getState().paused ? play.resume() : play.pause()),
      Enter: () => play.confirm(),
      Escape: () => play.cancel(),
      q: () => play.rotate(-1),
      e: () => play.rotate(1),
      PageUp: () => play.viewLevel(play.getState().viewed + 1),
      PageDown: () => play.viewLevel(play.getState().viewed - 1),
    }
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      const index = Number(event.key) - 1
      if (play.getState().team[index]) return play.select(index)
      actions[event.key]?.()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [play])
