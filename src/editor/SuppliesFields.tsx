import type { Supplies } from '../shared/mission/schema'
import { suppliesOf } from '../shared/world/rules'
import { NumberField } from './NumberField'

interface Props {
  era: string
  supplies: Supplies | undefined
  onChange: (supplies: Supplies) => void
}

export const SuppliesFields = ({ era, supplies = {}, onChange }: Props) => {
  const usual = suppliesOf(era)
  return (Object.keys(usual) as (keyof Supplies)[]).map((name) => (
    <NumberField
      key={name}
      label={`${name} (${usual[name]})`}
      step={1}
      value={supplies[name]}
      onChange={(count) => onChange({ ...supplies, [name]: count })}
    />
  ))
}
