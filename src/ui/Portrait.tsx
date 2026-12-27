import type { PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { AIR } from '../shared/world/rules'
import { Face } from './Face'
import { Icon } from './Icon'
import { useLongPress } from './useLongPress'
import { useSpecialistNames } from './useSpecialistNames'

type Member = PlayState['team'][number]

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

const stateOf = ({ condition, downLeft, level, waiting, wet, crawling, air }: Member) => {
  if (condition === 'dead') return texts.dead
  if (condition === 'down') return texts.down(downLeft)
  if (waiting) return texts.waiting
  if (wet) return crawling ? texts.underWater(Math.ceil(air)) : texts.swimming
  return level ? texts.level(level) : ''
}

export const Portrait = ({ member, era, selected, lead, shortcut, player, onSelect, onToggle }: Props) => {
  const { kind, uniform, exposure, planned, condition, mine, health, air } = member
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
      <span className="health">
        <span style={{ width: `${health}%` }} />
      </span>
    </button>
  )
}
