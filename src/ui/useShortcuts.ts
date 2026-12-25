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
      g: () => (play.getState().team[play.getState().selected]!.carrying ? play.dropBody() : play.use('carry')),
      r: () => play.use('revive'),
      f: () => play.use('shoot'),
      x: () => play.use('take'),
      h: () => play.use('heal'),
      u: () => play.use('uniform'),
      y: () => play.use('talk'),
      z: () => play.use('stone'),
      w: () => play.use('cut'),
      a: () => play.use('trap'),
      d: () => play.use('charge'),
      s: () => play.use('grenade'),
      l: () => play.togglePlanning(),
      ' ': () => play.launch(),
      F5: () => play.save(),
      F9: () => play.load(),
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
      const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key]
      if (!action) return
      event.preventDefault()
      action()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [play])
