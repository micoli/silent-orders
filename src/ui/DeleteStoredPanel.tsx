import type { StoredKind } from '../game/storageUsage'
import { language, texts } from '../i18n/texts'
import { missionById } from '../shared/mission/missions'
import { Panel } from './Panel'
import { useEscape } from './useEscape'

interface Props {
  mission: string
  kind: StoredKind
  onDelete: () => void
  onCancel: () => void
}

export const DeleteStoredPanel = ({ mission, kind, onDelete, onCancel }: Props) => {
  useEscape(onCancel)
  return (
    <Panel
      title={kind === 'saves' ? texts.deleteSavesQuestion : texts.deleteReplayQuestion}
      reference={missionById(mission)?.name[language] ?? mission}
      button={texts.deleteStored}
      onButton={onDelete}
      others={[{ icon: 'cancel', label: texts.cancel, onUse: onCancel }]}
    >
      <p>{texts.deleteStoredWarning}</p>
    </Panel>
  )
}
