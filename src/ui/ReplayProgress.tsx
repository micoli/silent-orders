import type { CSSProperties } from 'react'
import { texts } from '../i18n/texts'

interface Props {
  progress: number
  onSeek: (progress: number) => void
}

export const ReplayProgress = ({ progress, onSeek }: Props) => (
  <input
    type="range"
    className="progress"
    aria-label={texts.replayProgress}
    min={0}
    max={1}
    step={0.002}
    value={progress}
    style={{ '--done': `${progress * 100}%` } as CSSProperties}
    onChange={(event) => onSeek(event.target.valueAsNumber)}
  />
)
