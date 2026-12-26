interface Props {
  label: string
  value: string
  onChange: (value: string) => void
}

export const ParagraphsField = ({ label, value, onChange }: Props) => (
  <label>
    {label}
    <textarea rows={8} value={value} onChange={(event) => onChange(event.target.value)} />
  </label>
)
