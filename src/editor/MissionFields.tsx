import { ERAS, LIGHTS, MAX_HEIGHT, MAX_WIDTH, type MissionJson } from '../shared/mission/schema'
import { Choice } from './Choice'
import { EraFields } from './EraFields'
import { withEra } from './edits'
import { NumberField } from './NumberField'
import { ObjectiveFields } from './ObjectiveFields'
import { ParagraphsField } from './ParagraphsField'
import { TextField } from './TextField'
import { floorsFor } from './tools'

interface Props {
  json: MissionJson
  onChange: (json: MissionJson) => void
}

const QUIET = { kind: 'quiet' as const, name: { fr: 'Aucune alarme', en: 'No alarm' }, optional: true }
// Either both languages have something to say or the field is left out.
const inBoth = ({ fr, en }: { fr: string; en: string }) => (fr || en ? { fr: fr || '…', en: en || '…' } : undefined)

export const MissionFields = ({ json, onChange }: Props) => {
  const briefing = json.briefing ?? { fr: '', en: '' }
  const context = json.context ?? { fr: '', en: '' }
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
      <Choice label="Era" value={json.era} values={ERAS} onChange={(era) => onChange(withEra(json, era))} />
      {json.era === '2350' && <EraFields json={json} onChange={onChange} />}
      <Choice label="Ground" value={json.ground} values={floorsFor(json)} onChange={(ground) => onChange({ ...json, ground })} />
      <Choice label="Light" value={json.light} values={LIGHTS} onChange={(light) => onChange({ ...json, light })} />
      <TextField
        label="French briefing"
        value={briefing.fr}
        onChange={(fr) => onChange({ ...json, briefing: inBoth({ ...briefing, fr }) })}
      />
      <TextField
        label="English briefing"
        value={briefing.en}
        onChange={(en) => onChange({ ...json, briefing: inBoth({ ...briefing, en }) })}
      />
      <ParagraphsField
        label="French context"
        value={context.fr}
        onChange={(fr) => onChange({ ...json, context: inBoth({ ...context, fr }) })}
      />
      <ParagraphsField
        label="English context"
        value={context.en}
        onChange={(en) => onChange({ ...json, context: inBoth({ ...context, en }) })}
      />
      <h3>Objectives</h3>
      {json.objectives.map((objective, i) => (
        <ObjectiveFields
          key={i}
          era={json.era}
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
