import type { Stop } from '../shared/mission/schema'
import { StopFields } from './StopFields'

interface Props {
  patrol: Stop[]
  onChange: (patrol: Stop[]) => void
}

export const PatrolFields = ({ patrol, onChange }: Props) => (
  <ol className="patrol">
    {patrol.map((stop, i) => (
      <StopFields
        key={i}
        stop={stop}
        onChange={(next) => onChange(patrol.map((each, k) => (k === i ? next : each)))}
        onRemove={patrol.length > 1 ? () => onChange(patrol.filter((_, k) => k !== i)) : undefined}
      />
    ))}
  </ol>
)
