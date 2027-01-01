import { Dropdown } from './Dropdown'

interface Props<Value extends string> {
  label: string
  value: Value
  // `summary` is what the closed button shows, when it differs from the name in the list.
  options: readonly { value: Value; name: string; summary?: string }[]
  onChange: (value: Value) => void
}

export const Select = <Value extends string>({ label, value, options, onChange }: Props<Value>) => {
  const chosen = options.find((option) => option.value === value)
  return (
    <Dropdown label={label} summary={chosen?.summary ?? chosen?.name ?? ''}>
      {(close) => (
        <ul>
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                aria-pressed={option.value === value}
                onClick={() => {
                  onChange(option.value)
                  close()
                }}
              >
                {option.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dropdown>
  )
}
