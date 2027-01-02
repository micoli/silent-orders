import { useRef, useState } from 'react'
import { collectProgress, type Progress, readProgress, restoreProgress, writeProgress } from '../game/progressFile'
import { removeStored, type StoredKind, storageUsage } from '../game/storageUsage'
import { texts } from '../i18n/texts'
import { downloadText } from './downloadText'
import { Panel } from './Panel'
import { PanelActions } from './PanelActions'
import { RestorePanel } from './RestorePanel'
import { StorageList } from './StorageList'

const fileName = () => `united-freedom-shadows-${new Date().toISOString().slice(0, 10)}.json`

export const ProgressPanel = ({ onClose }: { onClose: () => void }) => {
  const picker = useRef<HTMLInputElement>(null)
  const [found, setFound] = useState<Progress | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const [usages, setUsages] = useState(storageUsage)

  const remove = async (mission: string, kind: StoredKind) => {
    const removed = await removeStored(mission, kind)
    setUsages(storageUsage())
    setProblem(removed ? null : texts.deleteFailed)
  }
  const exportFile = () => {
    setProblem(null)
    try {
      downloadText(fileName(), writeProgress(collectProgress(localStorage)))
    } catch {
      setProblem(texts.exportFailed)
    }
  }
  const open = async (file: File | undefined) => {
    if (!file) return
    const progress = readProgress(await file.text().catch(() => ''))
    setFound(progress)
    setProblem(progress ? null : texts.notProgress)
  }
  const restore = async (progress: Progress) => {
    // Settings are read once when the game starts.
    if (await restoreProgress(localStorage, progress)) return location.reload()
    setFound(null)
    setProblem(texts.importFailed)
  }

  if (found) return <RestorePanel progress={found} onRestore={() => void restore(found)} onCancel={() => setFound(null)} />
  return (
    <Panel
      title={texts.progress}
      button={texts.close}
      onButton={onClose}
      head={
        <>
          <p>{texts.progressHint}</p>
          <div className="orders">
            <PanelActions
              actions={[
                { icon: 'save', label: texts.exportProgress, onUse: exportFile },
                { icon: 'file', label: texts.importProgress, onUse: () => picker.current?.click() },
              ]}
            />
          </div>
          {problem && <p role="alert">{problem}</p>}
          {usages.length > 0 && (
            <h3>
              {texts.storageTitle} · {texts.volume(usages.reduce((total, { saves }) => total + saves, 0))}
            </h3>
          )}
        </>
      }
    >
      <StorageList usages={usages} onRemove={(mission, kind) => void remove(mission, kind)} />
      <input
        ref={picker}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={({ target }) => {
          void open(target.files?.[0])
          // Lets the same file be picked again.
          target.value = ''
        }}
      />
    </Panel>
  )
}
