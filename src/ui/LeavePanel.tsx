import { texts } from '../i18n/texts'
import { Panel } from './Panel'
import { useEscape } from './useEscape'

interface Props {
  // What becomes of the game.
  outcome: string
  onLeave: () => void
  onCancel: () => void
}

export const LeavePanel = ({ outcome, onLeave, onCancel }: Props) => {
  useEscape(onCancel)
  return (
    <Panel
      title={texts.leaveQuestion}
      button={texts.leave}
      onButton={onLeave}
      others={[{ icon: 'cancel', label: texts.cancel, onUse: onCancel }]}
    >
      <p>{outcome}</p>
    </Panel>
  )
}
