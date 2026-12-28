import type { PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { AIR } from '../shared/world/rules'
import { Face } from './Face'
import { Icon } from './Icon'
import { useLongPress } from './useLongPress'
import { useSpecialistNames } from './useSpecialistNames'

type Member = PlayState['team'][number]

const LOW_SUPPLY = 0.25

interface Props {
  member: Member
  era: MissionJson['era']
  selected: boolean
  // First of several selected.
  lead: boolean
  shortcut: number
  // Who plays them, when it is not the only player.
  player?: string
  onSelect: () => void
  onToggle: () => void
}

const stateOf = ({ condition, downLeft, level, waiting, wet, adrift, crawling, air, supply }: Member) => {
  if (condition === 'dead') return texts.dead
  if (condition === 'down') return texts.down(downLeft)
  if (waiting) return texts.waiting
  if (adrift && crawling) return texts.era2350.drifting(Math.ceil(air))
  if (wet && !adrift) return crawling ? texts.underWater(Math.ceil(air)) : texts.swimming
  if (supply !== null && supply < 1) return texts.airLeft(Math.round(supply * 100))
  if (adrift) return texts.era2350.inSpace
  return level ? texts.level(level) : ''
}

export const Portrait = ({ member, era, selected, lead, shortcut, player, onSelect, onToggle }: Props) => {
  const { kind, uniform, exposure, planned, condition, mine, health, air, supply } = member
  const names = useSpecialistNames()
  const { wasHeld, handlers } = useLongPress(onToggle)
  return (
    <button
      className={`portrait ${selected ? 'on' : ''} ${lead ? 'lead' : ''} ${condition} ${mine ? '' : 'theirs'}`}
      aria-pressed={selected}
      aria-label={names[kind]}
      {...handlers}
      onClick={(event) => {
        if (wasHeld()) return
        if (event.shiftKey) return onToggle()
        onSelect()
      }}
    >
      <Face kind={uniform === 'officer' ? 'officer' : uniform ? 'patroller' : kind} era={era} />
      <kbd>{shortcut}</kbd>
      {uniform && exposure > 0 && (
        <span className="badge exposed">
          <Icon name="sight" />
        </span>
      )}
      {planned && (
        <span className="badge planned">
          <Icon name={planned} />
        </span>
      )}
      <span className="who">
        {names[kind]}
        <small>{player ?? stateOf(member)}</small>
      </span>
      {air < AIR.seconds && (
        <span className="air">
          <span style={{ width: `${(air / AIR.seconds) * 100}%` }} />
        </span>
      )}
      {supply !== null && supply < 1 && (
        <span className={`supply ${supply <= LOW_SUPPLY ? 'low' : ''}`}>
          <span style={{ width: `${supply * 100}%` }} />
        </span>
      )}
      <span className="health">
        <span style={{ width: `${health}%` }} />
      </span>
    </button>
  )
}
