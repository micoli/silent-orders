interface Props {
  label: string
  value: string
  onChange: (value: string) => void
}

export const TextField = ({ label, value, onChange }: Props) => (
  <label>
    {label}
    <input value={value} onChange={(event) => onChange(event.target.value)} />
  </label>
)
