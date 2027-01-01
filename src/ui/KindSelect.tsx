import { texts } from '../i18n/texts'
import { CheckGroup } from './CheckGroup'
import { Dropdown } from './Dropdown'
import { MISSION_KINDS, type MissionKind } from './missionSearch'

interface Props {
  checked: MissionKind[]
  onChange: (checked: MissionKind[]) => void
}

export const KindSelect = ({ checked, onChange }: Props) => (
  <Dropdown
    label={texts.missionKindsLabel}
    summary={checked.length ? checked.map((kind) => texts.missionKinds[kind]).join(', ') : texts.kindLabel}
  >
    {() => (
      <CheckGroup
        label={texts.missionKindsLabel}
        options={MISSION_KINDS}
        names={texts.missionKinds}
        checked={checked}
        onChange={onChange}
      />
    )}
  </Dropdown>
)
