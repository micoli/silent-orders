import { Icon } from './Icon'
import type { IconName } from './iconPaths'
import { useLongPress } from './useLongPress'

interface Props {
  icon: IconName
  label: string
  // How many uses are left.
  left?: number | null
  shortcut?: string
  on: boolean
  disabled: boolean
  onUse: () => void
  // Shows what else the button offers, when held.
  onHold?: () => void
}

export const ActionButton = ({ icon, label, left = null, shortcut, on, disabled, onUse, onHold }: Props) => {
  const { wasHeld, handlers } = useLongPress(() => onHold?.(), true)
  return (
    <button
      className={`action ${on ? 'on' : ''}`}
      aria-pressed={on}
      disabled={disabled}
      {...(onHold && handlers)}
      onClick={(event) => {
        // A click from the keyboard has no count, and follows no press.
        if (event.detail && wasHeld()) return event.stopPropagation()
        onUse()
      }}
    >
      <span className="disc">
        <Icon name={icon} />
        {left !== null && <b>{left}</b>}
        {shortcut && <kbd>{shortcut}</kbd>}
      </span>
      {label}
    </button>
  )
}
