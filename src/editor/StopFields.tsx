import type { Stop } from '../shared/mission/schema'
import { NumberField } from './NumberField'

interface Props {
  stop: Stop
  onChange: (stop: Stop) => void
  onRemove?: () => void
}

export const StopFields = ({ stop, onChange, onRemove }: Props) => (
  <li>
    <NumberField label="X" value={stop.x} onChange={(x = 0) => onChange({ ...stop, x })} />
    <NumberField label="Y" value={stop.y} onChange={(y = 0) => onChange({ ...stop, y })} />
    <NumberField label="Level" step={1} value={stop.level} onChange={(level = 0) => onChange({ ...stop, level })} />
    <NumberField label="Wait (s)" value={stop.wait} onChange={(wait = 0) => onChange({ ...stop, wait })} />
    <NumberField label="Facing (°)" step={15} value={stop.facing} onChange={(facing) => onChange({ ...stop, facing })} />
    {onRemove && <button onClick={onRemove}>Remove this stop</button>}
  </li>
)
