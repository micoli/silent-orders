import { useEffect, useEffectEvent } from 'react'
import type { Play } from '../game/play'
import { ABILITY_NAMES, isOfEra } from '../shared/world/commands'
import { canChase } from './canChase'
import { ABILITY_KEYS, CRAWL_KEY, WAIT_KEY } from './keys'

const useOrDrop = (play: Play, key: string) => {
  const [ability, ...others] = ABILITY_NAMES.filter((each) => ABILITY_KEYS[each] === key && isOfEra(each, play.mission.era))
  if (!ability) return
  if (ability === 'carry' && play.getState().laden) play.dropBody()
  else if (others.length) play.useClosest([ability, ...others])
  else play.use(ability)
}

export const useShortcuts = (play: Play, listening: boolean, onEscape: () => void) => {
  const escape = useEffectEvent(onEscape)
  useEffect(() => {
    if (!listening) return
    const actions: Record<string, () => void> = {
      [CRAWL_KEY]: () => play.toggleCrawl(),
      v: () => play.toggleSight(),
      [WAIT_KEY]: () => play.holdWards(),
      b: () => play.toggleCones(),
      ...Object.fromEntries(Object.values(ABILITY_KEYS).map((key) => [key, () => useOrDrop(play, key)])),
      l: () => play.togglePlanning(),
      ' ': () => play.launch(),
      F5: () => play.save(),
      F9: () => play.load(),
      p: () => (play.getState().paused ? play.resume() : play.pause()),
      Delete: () => play.forget(),
      Backspace: () => play.forget(),
      Enter: () => play.confirm(),
      0: () => play.selectAll(),
      Escape: () => play.narrow() || escape(),
      ...(canChase && { F2: () => play.toggleChase() }),
      q: () => play.rotate(-1),
      e: () => play.rotate(1),
      PageUp: () => play.viewLevel(play.getState().viewed + 1),
      PageDown: () => play.viewLevel(play.getState().viewed - 1),
    }
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      // Read from the code of the key, which Shift and the layout leave alone.
      const digit = /^(?:Digit|Numpad)([0-9])$/.exec(event.code)?.[1]
      const index = Number(digit) - 1
      if (play.getState().team[index]) return event.shiftKey ? play.toggle(index) : play.select(index)
      const action = actions[digit ?? (event.key.length === 1 ? event.key.toLowerCase() : event.key)]
      if (!action) return
      event.preventDefault()
      action()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [play, listening])
}
