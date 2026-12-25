import { useState } from 'react'
import { texts } from '../i18n/texts'
import type { Action, Player } from '../net/protocol'
import type { SpecialistKind } from '../shared/mission/schema'
import { Icon } from './Icon'
import { ToolButton } from './ToolButton'

interface Props {
  kind: SpecialistKind
  owner: Player | undefined
  selfId: string
  others: Player[]
  onAct: (action: Action) => void
}

// Passes the selected specialist to another player, or takes them from one who is gone.
export const HandOver = ({ kind, owner, selfId, others, onAct }: Props) => {
  const [open, setOpen] = useState(false)
  if (!owner || owner.away)
    return (
      <button className="plain" onClick={() => onAct({ do: 'claim', kind })}>
        <Icon name="give" /> {texts.takeOver}
      </button>
    )
  if (owner.id !== selfId || !others.length) return null
  return (
    <>
      <ToolButton icon="give" label={texts.handOver} on={open} onUse={() => setOpen(!open)} />
      {open &&
        others.map(({ id, name }) => (
          <button
            className="plain"
            key={id}
            onClick={() => {
              onAct({ do: 'give', kind, to: id })
              setOpen(false)
            }}
          >
            {texts.give(name)}
          </button>
        ))}
    </>
  )
}
