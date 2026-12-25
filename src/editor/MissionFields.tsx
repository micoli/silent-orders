import { ERAS, LIGHTS, MAX_HEIGHT, MAX_WIDTH, type MissionJson, SURFACES } from '../shared/mission/schema'
import { Choice } from './Choice'
import { NumberField } from './NumberField'
import { ObjectiveFields } from './ObjectiveFields'
import { TextField } from './TextField'

interface Props {
  json: MissionJson
  onChange: (json: MissionJson) => void
}

const QUIET = { kind: 'quiet' as const, name: { fr: 'Aucune alarme', en: 'No alarm' }, optional: true }
// Either both languages have something to say or there is no briefing.
const briefed = ({ fr, en }: { fr: string; en: string }) => (fr || en ? { fr: fr || '…', en: en || '…' } : undefined)

export const MissionFields = ({ json, onChange }: Props) => {
  const briefing = json.briefing ?? { fr: '', en: '' }
  return (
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
      <TextField
        label="French briefing"
        value={briefing.fr}
        onChange={(fr) => onChange({ ...json, briefing: briefed({ ...briefing, fr }) })}
      />
      <TextField
        label="English briefing"
        value={briefing.en}
        onChange={(en) => onChange({ ...json, briefing: briefed({ ...briefing, en }) })}
      />
      <h3>Objectives</h3>
      {json.objectives.map((objective, i) => (
        <ObjectiveFields
          key={i}
          objective={objective}
          onChange={(next) => onChange({ ...json, objectives: json.objectives.map((each, k) => (k === i ? next : each)) })}
          onRemove={() => onChange({ ...json, objectives: json.objectives.filter((_, k) => k !== i) })}
        />
      ))}
      {!json.objectives.some(({ kind }) => kind === 'quiet') && (
        <button onClick={() => onChange({ ...json, objectives: [...json.objectives, QUIET] })}>Add “no alarm”</button>
      )}
    </section>
  )
}
