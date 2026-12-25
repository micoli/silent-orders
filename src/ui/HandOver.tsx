import { useState } from 'react'
import { texts } from '../i18n/texts'
import type { Action, Player } from '../net/protocol'
import type { SpecialistKind } from '../shared/mission/schema'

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
  if (!owner || owner.away) return <button onClick={() => onAct({ do: 'claim', kind })}>🤝 {texts.takeOver}</button>
  if (owner.id !== selfId || !others.length) return null
  return (
    <>
      <button className={open ? 'on' : ''} aria-expanded={open} aria-label={texts.handOver} onClick={() => setOpen(!open)}>
        🤝
      </button>
      {open &&
        others.map(({ id, name }) => (
          <button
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
