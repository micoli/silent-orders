import type { Supplies } from '../shared/mission/schema'
import { SUPPLIES } from '../shared/world/rules'
import { NumberField } from './NumberField'

interface Props {
  supplies: Supplies | undefined
  onChange: (supplies: Supplies) => void
}

export const SuppliesFields = ({ supplies = {}, onChange }: Props) =>
  (Object.keys(SUPPLIES) as (keyof Supplies)[]).map((name) => (
    <NumberField
      key={name}
      label={`${name} (${SUPPLIES[name]})`}
      step={1}
      value={supplies[name]}
      onChange={(count) => onChange({ ...supplies, [name]: count })}
    />
  ))
