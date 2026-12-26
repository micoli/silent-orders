import { texts } from '../i18n/texts'
import { extrasFor } from '../shared/mission/extra'
import type { MissionJson, SpecialistKind } from '../shared/mission/schema'
import { ExtraOption } from './ExtraOption'

interface Props {
  mission: MissionJson
  chosen: SpecialistKind | null
  hint?: string
  onChoose: (extra: SpecialistKind | null) => void
}

export const ExtraPicker = ({ mission, chosen, hint, onChoose }: Props) => {
  const extras = extrasFor(mission)
  if (!extras.length) return null
  return (
    <fieldset className="extras">
      <legend>{texts.extraTitle}</legend>
      <div className="options">
        {[null, ...extras].map((kind) => (
          <ExtraOption key={kind ?? 'nobody'} kind={kind} era={mission.era} chosen={kind === chosen} onChoose={() => onChoose(kind)} />
        ))}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </fieldset>
  )
}
