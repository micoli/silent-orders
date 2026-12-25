import { ERAS, LIGHTS, MAX_HEIGHT, MAX_WIDTH, type MissionJson, SURFACES } from '../shared/mission/schema'
import { Choice } from './Choice'
import { NumberField } from './NumberField'
import { TextField } from './TextField'

interface Props {
  json: MissionJson
  onChange: (json: MissionJson) => void
}

export const MissionFields = ({ json, onChange }: Props) => (
  <section>
    <h3>Mission</h3>
    <TextField label="Id" value={json.id} onChange={(id) => onChange({ ...json, id: id.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} />
    <TextField label="French name" value={json.name.fr} onChange={(fr) => onChange({ ...json, name: { ...json.name, fr } })} />
    <TextField label="English name" value={json.name.en} onChange={(en) => onChange({ ...json, name: { ...json.name, en } })} />
    <NumberField
      label="Width"
      step={1}
      value={json.width}
      onChange={(width = 10) => onChange({ ...json, width: Math.min(MAX_WIDTH, width) })}
    />
    <NumberField
      label="Height"
      step={1}
      value={json.height}
      onChange={(height = 10) => onChange({ ...json, height: Math.min(MAX_HEIGHT, height) })}
    />
    <Choice label="Era" value={json.era} values={ERAS} onChange={(era) => onChange({ ...json, era })} />
    <Choice label="Ground" value={json.ground} values={SURFACES} onChange={(ground) => onChange({ ...json, ground })} />
    <Choice label="Light" value={json.light} values={LIGHTS} onChange={(light) => onChange({ ...json, light })} />
  </section>
)
