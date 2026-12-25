import { useEffect, useRef, useState } from 'react'
import { language, texts } from '../i18n/texts'
import { NAME_LENGTH } from '../shared/world/saveTree'
import { Icon } from './Icon'
import { RenameForm } from './RenameForm'
import type { SaveRow } from './saveRows'

interface Props {
  row: SaveRow
  name: string
  current: boolean
  folded: boolean
  chosen: boolean
  loadLabel: string
  onChoose: () => void
  onFold: () => void
  onLoad: () => void
  // Absent when there is no room for one more named save.
  onRename?: (name: string) => void
  // Absent when only the host may.
  onRemove?: () => void
}

const DEEPEST = 6
const dates = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export const SaveItem = ({ row, name, current, folded, chosen, loadLabel, onChoose, onFold, onLoad, onRename, onRemove }: Props) => {
  const { entry, depth, behind } = row
  const [asking, setAsking] = useState<'name' | 'removal' | null>(null)
  const item = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (current) item.current?.scrollIntoView({ block: 'center' })
  }, [])
  useEffect(() => setAsking(null), [chosen])
  return (
    <li
      ref={item}
      className={`save ${entry.named ? '' : 'automatic'} ${current ? 'current' : ''} ${chosen ? 'on' : ''}`}
      style={{ marginLeft: Math.min(depth, DEEPEST) * 16 }}
    >
      <div className="save-line">
        <button className="save-name" aria-expanded={chosen} aria-current={current || undefined} onClick={onChoose}>
          <strong>{name}</strong>
          <small>
            {dates.format(entry.at)}
            {!entry.named && ` · ${texts.automatic}`}
            {current && ` · ${texts.playedFrom}`}
            {folded && ` · +${behind}`}
          </small>
        </button>
        {behind > 0 && (
          <button className="fold" aria-expanded={!folded} aria-label={texts.foldBranch} onClick={onFold}>
            <Icon name={folded ? 'down' : 'up'} />
          </button>
        )}
      </div>
      {chosen && asking === 'name' && onRename && (
        <RenameForm
          label={texts.saveNameLabel}
          name={name}
          maxLength={NAME_LENGTH}
          onCancel={() => setAsking(null)}
          onRename={(typed) => {
            if (typed !== name) onRename(typed)
            setAsking(null)
          }}
        />
      )}
      {chosen && asking !== 'name' && (
        <div className="save-actions">
          <button onClick={onLoad}>{loadLabel}</button>
          {onRename && <button onClick={() => setAsking('name')}>{texts.rename}</button>}
          {onRemove && asking !== 'removal' && <button onClick={() => setAsking('removal')}>{texts.remove}</button>}
          {onRemove && asking === 'removal' && (
            <button className="grave" onClick={onRemove}>
              {texts.confirmRemoval}
            </button>
          )}
        </div>
      )}
    </li>
  )
}
