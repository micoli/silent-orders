import type { KeyboardEvent } from 'react'

export interface MenuEntry {
  label: string
  detail?: string
  onUse: () => void
}

const STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 }

export const MainMenu = ({ entries }: { entries: MenuEntry[] }) => {
  const move = (event: KeyboardEvent<HTMLElement>) => {
    const step = STEPS[event.key]
    if (!step) return
    event.preventDefault()
    const items = [...event.currentTarget.querySelectorAll('button')]
    const at = items.indexOf(document.activeElement as HTMLButtonElement)
    items[(at + step + items.length) % items.length]?.focus()
  }
  return (
    <nav className="main-menu" onKeyDown={move}>
      {entries.map(({ label, detail, onUse }, i) => (
        <button key={label} autoFocus={i === 0} onClick={onUse}>
          <strong>{label}</strong>
          {detail && <small>{detail}</small>}
        </button>
      ))}
    </nav>
  )
}
