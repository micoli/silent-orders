import { Icon } from './Icon'
import type { IconName } from './iconPaths'

interface Props {
  icon: IconName
  label: string
  on?: boolean
  // The one that sets the plan going.
  main?: boolean
  onUse: () => void
}

export const PlanTool = ({ icon, label, on, main, onUse }: Props) => (
  <button className={`plan-tool ${on ? 'on' : ''} ${main ? 'go' : ''}`} aria-pressed={on} title={label} onClick={onUse}>
    <Icon name={icon} />
    <span>{label}</span>
  </button>
)
