interface Props {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export const CheckBox = ({ label, checked, onChange }: Props) => (
  <label>
    {label}
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
  </label>
)
