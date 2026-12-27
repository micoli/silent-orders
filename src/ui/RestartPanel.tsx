import { texts } from '../i18n/texts'
import { Panel } from './Panel'
import { useEscape } from './useEscape'

interface Props {
  onRestart: (keepPlan: boolean) => void
  onCancel: () => void
}

// Asked only when there is a plan.
export const RestartPanel = ({ onRestart, onCancel }: Props) => {
  useEscape(onCancel)
  return (
    <Panel
      title={texts.restartQuestion}
      button={texts.keepThePlan}
      onButton={() => onRestart(true)}
      others={[
        { icon: 'forget', label: texts.deleteThePlan, onUse: () => onRestart(false) },
        { icon: 'cancel', label: texts.cancel, onUse: onCancel },
      ]}
    >
      <p>{texts.restartOutcome}</p>
    </Panel>
  )
}
