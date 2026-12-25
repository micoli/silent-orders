import { useState } from 'react'
import { texts } from '../i18n/texts'

interface Props {
  label: string
  name: string
  maxLength: number
  // What an empty name falls back to.
  placeholder?: string
  onRename: (name: string) => void
  onCancel: () => void
}

export const RenameForm = ({ label, name, maxLength, placeholder, onRename, onCancel }: Props) => {
  const [typed, setTyped] = useState(name)
  return (
    <form
      className="rename"
      onSubmit={(event) => {
        event.preventDefault()
        onRename(typed)
      }}
      onKeyDown={({ key }) => key === 'Escape' && onCancel()}
    >
      <input
        autoFocus
        aria-label={label}
        value={typed}
        maxLength={maxLength}
        placeholder={placeholder}
        onFocus={({ target }) => target.select()}
        onChange={({ target }) => setTyped(target.value)}
      />
      <button type="submit">{texts.rename}</button>
      <button type="button" onClick={onCancel}>
        {texts.cancel}
      </button>
    </form>
  )
}
