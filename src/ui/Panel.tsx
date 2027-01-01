import type { ReactNode } from 'react'
import type { IconName } from './iconPaths'
import { PanelActions } from './PanelActions'

export interface PanelAction {
  icon: IconName
  label: string
  onUse: () => void
}

interface Props {
  title: string
  // Above the title.
  reference?: string
  // `field` leaves the map in sight, and free to be moved; `file` is wide enough to read a mission file.
  kind?: 'field' | 'file' | 'full'
  // Stays at the top, with the title, while the rest scrolls.
  head?: ReactNode
  children?: ReactNode
  button: string
  // Absent when there is nothing to do but wait.
  onButton?: () => void
  others?: PanelAction[]
}

export const Panel = ({ title, reference, kind = 'full', button, onButton, others = [], head, children }: Props) => (
  <div className={`panel ${kind}`}>
    <div className="paper" role="dialog" aria-label={title}>
      {reference && <p className="reference">{reference}</p>}
      {head ? (
        <header className="head">
          <h2>{title}</h2>
          {head}
        </header>
      ) : (
        <h2>{title}</h2>
      )}
      {children}
      <div className="orders">
        <button className="main" disabled={!onButton} onClick={onButton}>
          {button}
        </button>
        <PanelActions actions={others} />
      </div>
    </div>
  </div>
)
