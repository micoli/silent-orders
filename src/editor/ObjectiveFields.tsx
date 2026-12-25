import { ITEMS } from '../shared/mission/catalog'
import type { ObjectiveJson } from '../shared/mission/schema'
import { Choice } from './Choice'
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
      {kind === 'reach' && <ShapeFields shape={objective.shape} onChange={(shape) => onChange({ ...objective, shape })} />}
      <label>
        Optional
        <input type="checkbox" checked={optional} onChange={(event) => onChange({ ...objective, optional: event.target.checked })} />
      </label>
      {onRemove && <button onClick={onRemove}>Remove</button>}
    </div>
  )
}
