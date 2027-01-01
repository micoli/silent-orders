import { texts } from '../i18n/texts'
import { PLAYABLE_ERAS } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'
import { Select } from './Select'

interface Props {
  // Absent for every era.
  era?: MissionJson['era']
  onChange: (era?: MissionJson['era']) => void
}

export const EraSelect = ({ era, onChange }: Props) => (
  <Select
    label={texts.eraLabel}
    value={era ?? ''}
    options={[
      { value: '', name: texts.allEras, summary: texts.eraLabel },
      ...PLAYABLE_ERAS.map((each) => ({ value: each, name: texts.eras[each] })),
    ]}
    onChange={(value) => onChange(value || undefined)}
  />
)
