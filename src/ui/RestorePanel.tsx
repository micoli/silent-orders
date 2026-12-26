import { type Progress, progressCounts } from '../game/progressFile'
import { texts } from '../i18n/texts'
import { Panel } from './Panel'

interface Props {
  progress: Progress
  onRestore: () => void
  onCancel: () => void
}

export const RestorePanel = ({ progress, onRestore, onCancel }: Props) => {
  const { won, saved } = progressCounts(progress)
  return (
    <Panel
      title={texts.importQuestion}
      button={texts.importProgress}
      onButton={onRestore}
      others={[{ icon: 'cancel', label: texts.cancel, onUse: onCancel }]}
    >
      <p>{texts.progressFound(won, saved)}</p>
      <p className="hint">{texts.importReplaces}</p>
    </Panel>
  )
}
