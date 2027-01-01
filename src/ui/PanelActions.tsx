import { Icon } from './Icon'
import type { PanelAction } from './Panel'

export const PanelActions = ({ actions }: { actions: PanelAction[] }) =>
  actions.map(({ icon, label, onUse }) => (
    <button key={label} onClick={onUse}>
      <Icon name={icon} />
      {label}
    </button>
  ))
