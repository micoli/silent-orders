import { useSyncExternalStore } from 'react'
import { changeTextSize, nextTextSize, onTextSize, textSize } from './textSize'

interface Props {
  step: -1 | 1
  label: string
}

export const TextSizeButton = ({ step, label }: Props) => {
  const next = nextTextSize(useSyncExternalStore(onTextSize, textSize), step)
  return (
    <button aria-label={label} title={label} disabled={next === undefined} onClick={() => next !== undefined && changeTextSize(next)}>
      {step < 0 ? 'A−' : 'A+'}
    </button>
  )
}
