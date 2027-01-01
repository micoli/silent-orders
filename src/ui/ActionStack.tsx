import { type ReactNode, useEffect, useRef, useState } from 'react'

interface Props {
  // What the chevron offers.
  label: string
  disabled: boolean
  // Keeps the extra button shown while it is the one in use.
  pinned: boolean
  extra: ReactNode
  children: (reveal: () => void) => ReactNode
}

// A button which, held or by its chevron, shows another one above it.
export const ActionStack = ({ label, disabled, pinned, extra, children }: Props) => {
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
  return (
    <div className="stack" ref={root}>
      {(open || pinned) && (
        <div className="above" onClick={close}>
          {extra}
        </div>
      )}
      <div onClick={close}>{children(() => setOpen(true))}</div>
      <button className="more" aria-label={label} aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)} />
    </div>
  )
}
