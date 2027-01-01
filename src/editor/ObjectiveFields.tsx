import { ITEMS } from '../shared/mission/catalog'
import { wallUnder } from '../shared/mission/compile'
import type { ObjectiveJson } from '../shared/mission/schema'
import { CheckBox } from './CheckBox'
import { Choice } from './Choice'
import { NumberField } from './NumberField'
import { ShapeFields } from './ShapeFields'
import { TextField } from './TextField'

interface Props {
  objective: ObjectiveJson
  onChange: (objective: ObjectiveJson) => void
  onRemove?: () => void
}

export const ObjectiveFields = ({ objective, onChange, onRemove }: Props) => {
  const { name, optional, kind } = objective
  return (
    <div className="objective">
      <TextField label={`French (${kind})`} value={name.fr} onChange={(fr) => onChange({ ...objective, name: { ...name, fr } })} />
      <TextField label="English" value={name.en} onChange={(en) => onChange({ ...objective, name: { ...name, en } })} />
      {kind === 'take' && (
        <Choice label="Item" value={objective.item} values={ITEMS} onChange={(item) => onChange({ ...objective, item })} />
      )}
      {(kind === 'reach' || kind === 'escort') && (
        <ShapeFields shape={objective.shape} onChange={(shape) => onChange({ ...objective, shape })} />
      )}
      {kind === 'destroy' && (
        <CheckBox
          label="On a detonator"
          checked={objective.detonator ?? false}
          onChange={(detonator) => onChange({ ...objective, detonator: detonator || undefined })}
        />
      )}
      {kind === 'destroy' && (
        <CheckBox
          label="Opens the wall it stands on"
          checked={!!objective.opens}
          onChange={(opens) => onChange({ ...objective, opens: opens ? wallUnder(objective.target) : undefined })}
        />
      )}
      {kind === 'escort' && (
        <NumberField
          label="Ward group"
          step={1}
          value={objective.group + 1}
          onChange={(group = 1) => onChange({ ...objective, group: Math.max(0, group - 1) })}
        />
      )}
      {kind === 'escort' && (
        <NumberField
          label="At least (empty: all)"
          step={1}
          value={objective.minimum}
          onChange={(minimum) => onChange({ ...objective, minimum })}
        />
      )}
      {kind === 'escort' && (
        <label>
          Passing through
          <input
            type="checkbox"
            checked={objective.passing ?? false}
            onChange={(event) => onChange({ ...objective, passing: event.target.checked || undefined })}
          />
        </label>
      )}
      <label>
        Optional
        <input type="checkbox" checked={optional} onChange={(event) => onChange({ ...objective, optional: event.target.checked })} />
      </label>
      {onRemove && <button onClick={onRemove}>Remove</button>}
    </div>
  )
}
