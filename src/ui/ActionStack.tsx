import { type ReactNode, useEffect, useRef, useState } from 'react'

interface Props {
  // What the chevron offers.
  label: string
  disabled: boolean
  extra: ReactNode
  children: (toggle: () => void) => ReactNode
}

// A button which, held or by its chevron, shows or hides others above it.
export const ActionStack = ({ label, disabled, extra, children }: Props) => {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = ({ target }: Event) => {
      if (!root.current?.contains(target as Node)) setOpen(false)
    }
    addEventListener('pointerdown', close, true)
    return () => removeEventListener('pointerdown', close, true)
  }, [open])
  const close = () => setOpen(false)
  const toggle = () => setOpen((shown) => !shown)
  return (
    <div className="stack" ref={root}>
      {open && (
        <div className="above" onClick={close}>
          {extra}
        </div>
      )}
      <div onClick={close}>{children(toggle)}</div>
      <button className="more" aria-label={label} aria-expanded={open} disabled={disabled} onClick={toggle} />
    </div>
  )
}
