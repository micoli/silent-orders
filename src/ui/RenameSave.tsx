import { useState } from 'react'
import { texts } from '../i18n/texts'
import { NAME_LENGTH } from '../shared/world/saveTree'

interface Props {
  name: string
  onRename: (name: string) => void
  onCancel: () => void
}

export const RenameSave = ({ name, onRename, onCancel }: Props) => {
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
        aria-label={texts.saveNameLabel}
        value={typed}
        maxLength={NAME_LENGTH}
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
