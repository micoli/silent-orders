import type { PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import type { SpecialistKind } from '../shared/mission/schema'

const ICONS: Record<SpecialistKind, string> = {
  infiltrator: '🥷',
  marksman: '🎯',
  sapper: '🧨',
  diver: '🤿',
  spy: '🕵️',
  technician: '🔧',
}

type Member = PlayState['team'][number]

interface Props {
  member: Member
  selected: boolean
  onSelect: () => void
}

const placeOf = ({ condition, downLeft, level }: Member) => {
  if (condition === 'dead') return texts.dead
  return condition === 'down' ? texts.down(downLeft) : texts.level(level)
}

export const Portrait = ({ member, selected, onSelect }: Props) => (
  <button className={`portrait ${selected ? 'on' : ''} ${member.condition}`} aria-pressed={selected} onClick={onSelect}>
    <span className="icon">{ICONS[member.kind]}</span>
    {texts.specialists[member.kind]}
    <small>{placeOf(member)}</small>
    <span className="health">
      <span style={{ width: `${member.health}%` }} />
    </span>
  </button>
)
