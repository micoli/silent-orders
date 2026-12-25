import { texts } from '../i18n/texts'
import type { MissionJson, SpecialistKind } from '../shared/mission/schema'
import { Face } from './Face'

interface Props {
  kind: SpecialistKind
  era: MissionJson['era']
  owner: string | undefined
  mine: boolean
  onToggle: () => void
}

export const SpecialistChoice = ({ kind, era, owner, mine, onToggle }: Props) => (
  <button className={`portrait ${mine ? 'on' : ''}`} aria-pressed={mine} disabled={!!owner && !mine} onClick={onToggle}>
    <Face kind={kind} era={era} />
    <span className="who">
      {texts.specialists[kind]}
      <small>{owner ?? '—'}</small>
    </span>
  </button>
)
