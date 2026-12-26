import type { VehicleJson } from '../shared/mission/schema'
import { VEHICLES } from '../shared/mission/vehicles'
import { Choice } from './Choice'
import { NumberField } from './NumberField'

interface Props {
  model: string
  crew: VehicleJson['crew']
  onChange: (crew: VehicleJson['crew']) => void
}

const KINDS = ['patroller', 'officer'] as const

export const CrewFields = ({ model, crew, onChange }: Props) => {
  const change = (i: number, changes: object) => onChange(crew.map((each, k) => (k === i ? { ...each, ...changes } : each)))
  return (
    <ol className="patrol">
      {crew.map(({ kind, facing }, i) => (
        <li key={i}>
          <Choice label={i ? `Passenger ${i}` : 'Driver'} value={kind} values={KINDS} onChange={(next) => change(i, { kind: next })} />
          <NumberField label="Looks at (°)" step={15} value={facing} onChange={(next = 0) => change(i, { facing: next })} />
          {i > 0 && <button onClick={() => onChange(crew.filter((_, k) => k !== i))}>Remove</button>}
        </li>
      ))}
      {crew.length < (VEHICLES[model]?.seats.length ?? 0) && (
        <button onClick={() => onChange([...crew, { kind: 'patroller', facing: 90 }])}>Add a passenger</button>
      )}
    </ol>
  )
}
