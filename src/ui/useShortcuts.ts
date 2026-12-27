import { useEffect, useEffectEvent } from 'react'
import type { Play } from '../game/play'
import { ABILITY_NAMES, type Ability } from '../shared/world/commands'
import { ABILITY_KEYS, CRAWL_KEY } from './keys'

const useOrDrop = (play: Play, ability: Ability) => {
  if (ability === 'carry' && play.getState().laden) play.dropBody()
  else play.use(ability)
}

export const useShortcuts = (play: Play, listening: boolean, onEscape: () => void) => {
  const escape = useEffectEvent(onEscape)
  useEffect(() => {
    if (!listening) return
    const actions: Record<string, () => void> = {
      [CRAWL_KEY]: () => play.toggleCrawl(),
      v: () => play.toggleSight(),
      b: () => play.toggleCones(),
      ...Object.fromEntries(ABILITY_NAMES.map((ability) => [ABILITY_KEYS[ability], () => useOrDrop(play, ability)])),
      l: () => play.togglePlanning(),
      ' ': () => play.launch(),
      F5: () => play.save(),
      F9: () => play.load(),
      p: () => (play.getState().paused ? play.resume() : play.pause()),
      Delete: () => play.forget(),
      Backspace: () => play.forget(),
      Enter: () => play.confirm(),
      Escape: () => escape(),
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
  }, [play, listening])
}
