import { useEffect, useEffectEvent } from 'react'
import { texts } from '../i18n/texts'
import { Panel } from './Panel'

interface Props {
  // What becomes of the game.
  outcome: string
  onLeave: () => void
  onCancel: () => void
}

export const LeavePanel = ({ outcome, onLeave, onCancel }: Props) => {
  const press = useEffectEvent(({ key }: KeyboardEvent) => {
    if (key === 'Escape') onCancel()
  })
  useEffect(() => {
    const listen = (event: KeyboardEvent) => press(event)
    addEventListener('keydown', listen)
    return () => removeEventListener('keydown', listen)
  }, [])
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
