import { WARD_LOOKS, WARD_VOICES, type WardGroupJson } from '../shared/mission/schema'
import { CheckBox } from './CheckBox'
import { Choice } from './Choice'
import { TextField } from './TextField'

export const WardFields = ({ group, onChange }: { group: WardGroupJson; onChange: (group: WardGroupJson) => void }) => {
  const { name, look, voice, tied, members } = group
  return (
    <>
      <TextField label="French" value={name.fr} onChange={(fr) => onChange({ ...group, name: { ...name, fr } })} />
      <TextField label="English" value={name.en} onChange={(en) => onChange({ ...group, name: { ...name, en } })} />
      <Choice label="Look" value={look} values={WARD_LOOKS} onChange={(look) => onChange({ ...group, look })} />
      <Choice label="Voice" value={voice} values={WARD_VOICES} onChange={(voice) => onChange({ ...group, voice })} />
      <CheckBox label="Tied" checked={tied} onChange={(tied) => onChange({ ...group, tied })} />
      <p>{members.length} in the group. With it selected, the ward tool adds one.</p>
    </>
  )
}
