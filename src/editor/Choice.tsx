interface Props<T extends string> {
  label: string
  value: T
  values: readonly T[]
  onChange: (value: T) => void
}

export const Choice = <T extends string>({ label, value, values, onChange }: Props<T>) => (
  <label>
    {label}
    <select value={value} onChange={(event) => onChange(event.target.value as T)}>
      {values.map((each) => (
        <option key={each}>{each}</option>
      ))}
    </select>
  </label>
)
