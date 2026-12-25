import type { ReactNode } from 'react'

interface Props {
  title: string
  // Above the title.
  reference?: string
  // `field` leaves the map in sight, and free to be moved.
  kind?: 'field' | 'full'
  children?: ReactNode
  button: string
  // Absent when there is nothing to do but wait.
  onButton?: () => void
  others?: { label: string; onUse: () => void }[]
}

export const Panel = ({ title, reference, kind = 'full', button, onButton, others = [], children }: Props) => (
  <div className={`panel ${kind}`}>
    <div className="paper" role="dialog" aria-label={title}>
      {reference && <p className="reference">{reference}</p>}
      <h2>{title}</h2>
      {children}
      <div className="orders">
        <button className="main" disabled={!onButton} onClick={onButton}>
          {button}
        </button>
        {others.map(({ label, onUse }) => (
          <button key={label} onClick={onUse}>
            {label}
          </button>
        ))}
      </div>
    </div>
  </div>
)
