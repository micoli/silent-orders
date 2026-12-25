import type { PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import { ABILITY_ICONS, SPECIALIST_ICONS } from './icons'

type Member = PlayState['team'][number]

interface Props {
  member: Member
  selected: boolean
  // Who plays them, when it is not the only player.
  player?: string
  onSelect: () => void
}

const placeOf = ({ condition, downLeft, level }: Member) => {
  if (condition === 'dead') return texts.dead
  return condition === 'down' ? texts.down(downLeft) : texts.level(level)
}

const iconOf = (planned: NonNullable<Member['planned']>) => {
  if (planned === 'walk') return '👣'
  if (planned === 'crawl') return '🐍'
  return ABILITY_ICONS[planned === 'drop' ? 'carry' : planned]
}

export const Portrait = ({ member, selected, player, onSelect }: Props) => (
  <button
    className={`portrait ${selected ? 'on' : ''} ${member.condition} ${member.mine ? '' : 'theirs'}`}
    aria-pressed={selected}
    onClick={onSelect}
  >
    <span className="icon">{SPECIALIST_ICONS[member.kind]}</span>
    {texts.specialists[member.kind]}
    <small>{placeOf(member)}</small>
    {player && <small className="player">{player}</small>}
    {member.uniform && <span className="badge">{member.exposure > 0 ? '👁' : member.uniform === 'officer' ? '🎖️' : '👔'}</span>}
    {member.planned && <span className="badge planned">{iconOf(member.planned)}</span>}
    <span className="health">
      <span style={{ width: `${member.health}%` }} />
    </span>
  </button>
)
