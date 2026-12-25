import type { MissionJson, SpecialistKind } from '../shared/mission/schema'
import { Face } from './Face'
import { useSpecialistNames } from './useSpecialistNames'

interface Props {
  kind: SpecialistKind
  era: MissionJson['era']
  owner: string | undefined
  mine: boolean
  onToggle: () => void
}

export const SpecialistChoice = ({ kind, era, owner, mine, onToggle }: Props) => {
  const names = useSpecialistNames()
  return (
    <button className={`portrait ${mine ? 'on' : ''}`} aria-pressed={mine} disabled={!!owner && !mine} onClick={onToggle}>
      <Face kind={kind} era={era} />
      <span className="who">
        {names[kind]}
        <small>{owner ?? '—'}</small>
      </span>
    </button>
  )
}
