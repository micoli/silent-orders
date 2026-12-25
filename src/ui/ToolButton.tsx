import { Icon } from './Icon'
import type { IconName } from './iconPaths'

interface Props {
  icon: IconName
  label: string
  // Absent when it cannot be on or off.
  on?: boolean
  disabled?: boolean
  onUse: () => void
}

export const ToolButton = ({ icon, label, on, disabled, onUse }: Props) => (
  <button className={`tool ${on ? 'on' : ''}`} aria-pressed={on} aria-label={label} title={label} disabled={disabled} onClick={onUse}>
    <Icon name={icon} />
  </button>
)
