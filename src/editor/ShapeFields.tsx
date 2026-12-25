import type { ShapeJson } from '../shared/mission/schema'
import { NumberField } from './NumberField'

interface Props {
  shape: ShapeJson
  onChange: (shape: ShapeJson) => void
}

export const ShapeFields = ({ shape, onChange }: Props) => {
  if ('points' in shape) return <p className="hint">Polygon of {shape.points.length} points: drag them on the map.</p>
  const { x, y, width, height } = shape
  return (
    <>
      <NumberField label="X" value={x} onChange={(next = 0) => onChange({ ...shape, x: next })} />
      <NumberField label="Y" value={y} onChange={(next = 0) => onChange({ ...shape, y: next })} />
      <NumberField label="Width" value={width} onChange={(next = 1) => onChange({ ...shape, width: next })} />
      <NumberField label="Height" value={height} onChange={(next = 1) => onChange({ ...shape, height: next })} />
      <button
        onClick={() =>
          onChange({
            points: [
              [x, y],
              [x + width / 2, y],
              [x + width, y],
              [x + width, y + height],
              [x, y + height],
            ],
          })
        }
      >
        Turn into a polygon
      </button>
    </>
  )
}
