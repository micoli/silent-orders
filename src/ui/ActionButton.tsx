import { Icon } from './Icon'
import type { IconName } from './iconPaths'

interface Props {
  icon: IconName
  label: string
  // How many uses are left.
  left?: number | null
  shortcut?: string
  on: boolean
  disabled: boolean
  onUse: () => void
}

export const ActionButton = ({ icon, label, left = null, shortcut, on, disabled, onUse }: Props) => (
  <button className={`action ${on ? 'on' : ''}`} aria-pressed={on} disabled={disabled} onClick={onUse}>
    <span className="disc">
      <Icon name={icon} />
      {left !== null && <b>{left}</b>}
      {shortcut && <kbd>{shortcut}</kbd>}
    </span>
    {label}
  </button>
)
