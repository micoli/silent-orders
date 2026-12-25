import type { PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { Face } from './Face'
import { Icon } from './Icon'
import { useSpecialistNames } from './useSpecialistNames'

type Member = PlayState['team'][number]

interface Props {
  member: Member
  era: MissionJson['era']
  selected: boolean
  shortcut: number
  // Who plays them, when it is not the only player.
  player?: string
  onSelect: () => void
}

const stateOf = ({ condition, downLeft, level, waiting }: Member) => {
  if (condition === 'dead') return texts.dead
  if (condition === 'down') return texts.down(downLeft)
  if (waiting) return texts.waiting
  return level ? texts.level(level) : ''
}

export const Portrait = ({ member, era, selected, shortcut, player, onSelect }: Props) => {
  const { kind, uniform, exposure, planned, condition, mine, health } = member
  const names = useSpecialistNames()
  return (
    <button
      className={`portrait ${selected ? 'on' : ''} ${condition} ${mine ? '' : 'theirs'}`}
      aria-pressed={selected}
      aria-label={names[kind]}
      onClick={onSelect}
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
      <span className="health">
        <span style={{ width: `${health}%` }} />
      </span>
    </button>
  )
}
