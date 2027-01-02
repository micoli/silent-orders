import { useState } from 'react'
import { texts } from '../i18n/texts'

interface Props {
  label: string
  bytes: number
  // Names the button for a screen reader, among all the others.
  mission: string
  onRemove: () => void
}

export const StoredLine = ({ label, bytes, mission, onRemove }: Props) => {
  const [asking, setAsking] = useState(false)
  if (!bytes) return null
  return (
    <div className="stored-line">
      <span>
        {label} · {texts.volume(bytes)}
      </span>
      {!asking && (
        <button aria-label={`${texts.deleteStored} · ${label} · ${mission}`} onClick={() => setAsking(true)}>
          {texts.deleteStored}
        </button>
      )}
      {asking && (
        <button className="grave" aria-label={`${texts.confirmRemoval} · ${label} · ${mission}`} onClick={onRemove}>
          {texts.confirmRemoval}
        </button>
      )}
    </div>
  )
}
