import { texts } from '../i18n/texts'

interface Props {
  label: string
  bytes: number
  // Names the button for a screen reader, among all the others.
  mission: string
  onRemove: () => void
}

export const StoredLine = ({ label, bytes, mission, onRemove }: Props) => {
  if (!bytes) return null
  return (
    <div className="stored-line">
      <span>
        {label} · {texts.volume(bytes)}
      </span>
      <button aria-label={`${texts.deleteStored} · ${label} · ${mission}`} onClick={onRemove}>
        {texts.deleteStored}
      </button>
    </div>
  )
}
