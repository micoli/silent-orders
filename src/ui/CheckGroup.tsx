interface Props<Option extends string> {
  label: string
  options: readonly Option[]
  names: Record<Option, string>
  checked: Option[]
  onChange: (checked: Option[]) => void
}

export const CheckGroup = <Option extends string>({ label, options, names, checked, onChange }: Props<Option>) => (
  <fieldset className="check-group" aria-label={label}>
    {options.map((option) => (
      <label key={option} className="check">
        <input
          type="checkbox"
          checked={checked.includes(option)}
          onChange={() => onChange(checked.includes(option) ? checked.filter((each) => each !== option) : [...checked, option])}
        />
        {names[option]}
      </label>
    ))}
  </fieldset>
)
