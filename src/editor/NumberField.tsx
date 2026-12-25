interface Props {
  label: string
  value: number | undefined
  step?: number
  onChange: (value: number | undefined) => void
}

export const NumberField = ({ label, value, step = 0.5, onChange }: Props) => (
  <label>
    {label}
    <input
      type="number"
      step={step}
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value === '' ? undefined : Number(event.target.value))}
    />
  </label>
)
