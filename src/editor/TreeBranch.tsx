import type { ReactNode } from 'react'
import { useStored } from './useStored'

interface Props {
  id: string
  label: string
  initiallyOpen?: boolean
  forced?: boolean
  children: ReactNode
}

export const TreeBranch = ({ id, label, initiallyOpen = true, forced = false, children }: Props) => {
  const [open, setOpen] = useStored(`editor.branch.${id}`, initiallyOpen)
  const shown = forced || open
  return (
    <li>
      <button aria-expanded={shown} onClick={() => setOpen(!open)}>
        {shown ? '▾' : '▸'} {label}
      </button>
      {shown && <ul>{children}</ul>}
    </li>
  )
}
