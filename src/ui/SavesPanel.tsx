import { type ReactNode, useState } from 'react'
import { language, texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { isFull, type SaveOutline } from '../shared/world/saveTree'
import { Icon } from './Icon'
import { Panel } from './Panel'
import { SaveItem } from './SaveItem'
import { saveName } from './saveName'
import { saveRows } from './saveRows'

interface Props {
  mission: MissionJson
  saves: SaveOutline
  loadLabel?: string
  // Absent when only the host may.
  onRestart?: () => void
  onLoad: (save: number) => void
  onRename: (save: number, name: string) => void
  // Absent when only the host may.
  onRemove?: (save: number) => void
  onClose: () => void
  children?: ReactNode
}

export const SavesPanel = ({
  mission,
  saves,
  loadLabel = texts.loadThis,
  onRestart,
  onLoad,
  onRename,
  onRemove,
  onClose,
  children,
}: Props) => {
  const [folded, setFolded] = useState<ReadonlySet<number>>(new Set())
  const [chosen, setChosen] = useState<number | null>(saves.current)
  const full = isFull(saves)
  const fold = (id: number) => {
    const next = new Set(folded)
    if (!next.delete(id)) next.add(id)
    setFolded(next)
  }
  return (
    <Panel title={texts.saves} reference={mission.name[language]} button={texts.back} onButton={onClose}>
      {children}
      {!saves.saves.length && <p className="hint">{texts.noSave}</p>}
      <ul className="saves">
        {onRestart && (
          <li className="save">
            <div className="save-line">
              <button className="save-name" onClick={onRestart}>
                <strong>
                  <Icon name="restart" /> {texts.restart}
                </strong>
              </button>
            </div>
          </li>
        )}
        {saveRows(saves.saves, folded).map((row) => {
          const { id, named } = row.entry
          return (
            <SaveItem
              key={id}
              row={row}
              name={saveName(row.entry, mission.objectives)}
              current={id === saves.current}
              folded={folded.has(id)}
              chosen={id === chosen}
              loadLabel={loadLabel}
              onChoose={() => setChosen(id === chosen ? null : id)}
              onFold={() => fold(id)}
              onLoad={() => onLoad(id)}
              onRename={named || !full ? (name) => onRename(id, name) : undefined}
              onRemove={onRemove && (() => onRemove(id))}
            />
          )
        })}
      </ul>
    </Panel>
  )
}
