import { texts } from '../i18n/texts'
import type { MissionJson, SpecialistKind } from '../shared/mission/schema'
import { Face } from './Face'
import { useSpecialistNames } from './useSpecialistNames'

interface Props {
  // Null for nobody.
  kind: SpecialistKind | null
  era: MissionJson['era']
  chosen: boolean
  onChoose: () => void
}

export const ExtraOption = ({ kind, era, chosen, onChoose }: Props) => {
  const names = useSpecialistNames()
  return (
    <button aria-pressed={chosen} onClick={onChoose}>
      {kind ? <Face kind={kind} era={era} /> : <span className="face nobody">—</span>}
      <span className="name">{kind ? names[kind] : texts.noExtra}</span>
    </button>
  )
}
