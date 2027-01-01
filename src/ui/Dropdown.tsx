import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'

interface Props {
  label: string
  // What the closed button shows.
  summary: string
  children: (close: () => void) => ReactNode
}

export const Dropdown = ({ label, summary, children }: Props) => {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const closeOutside = ({ target }: PointerEvent) => {
      if (!root.current?.contains(target as Node)) setOpen(false)
    }
    addEventListener('pointerdown', closeOutside)
    return () => removeEventListener('pointerdown', closeOutside)
  }, [open])
  const close = () => {
    setOpen(false)
    toggle.current?.focus()
  }
  return (
    <div
      ref={root}
      className="dropdown"
      onKeyDown={(event) => {
        if (!open || event.key !== 'Escape') return
        event.stopPropagation()
        close()
      }}
      onBlur={({ currentTarget, relatedTarget }) => relatedTarget && !currentTarget.contains(relatedTarget) && setOpen(false)}
    >
      <button
        ref={toggle}
        type="button"
        className="dropdown-value"
        aria-label={`${label}, ${summary}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>{summary}</span>
        <Icon name="down" />
      </button>
      {open && <div className="dropdown-panel">{children(close)}</div>}
    </div>
  )
}
