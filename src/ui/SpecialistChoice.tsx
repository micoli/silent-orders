import { texts } from '../i18n/texts'
import type { SpecialistKind } from '../shared/mission/schema'
import { SPECIALIST_ICONS } from './icons'

interface Props {
  kind: SpecialistKind
  owner: string | undefined
  mine: boolean
  onToggle: () => void
}

export const SpecialistChoice = ({ kind, owner, mine, onToggle }: Props) => (
  <button className={`portrait ${mine ? 'on' : ''}`} aria-pressed={mine} disabled={!!owner && !mine} onClick={onToggle}>
    <span className="icon">{SPECIALIST_ICONS[kind]}</span>
    {texts.specialists[kind]}
    <small>{owner ?? '—'}</small>
  </button>
)
