import { type PointerEvent, useRef } from 'react'
import { texts } from '../i18n/texts'
import { clock } from './clock'

const LOWEST_BAR = 0.08
// How far from the position the bars move with the voice.
const VOICED_BARS = 3

type Props = { peaks: number[]; playing: boolean; time: number; duration: number; onSeek: (to: number) => void }

export const Waveform = ({ peaks, playing, time, duration, onSeek }: Props) => {
  const played = duration ? (time / duration) * peaks.length : 0

  const classOf = (bar: number) => {
    const voiced = playing && Math.abs(bar + 0.5 - played) < VOICED_BARS
    return `${bar < played ? 'played' : ''} ${voiced ? 'voiced' : ''}`.trim() || undefined
  }

  const grabbedAt = useRef(0)

  const seekTo = ({ currentTarget, clientX }: PointerEvent) => {
    const { left, width } = currentTarget.getBoundingClientRect()
    onSeek(Math.min(1, Math.max(0, (clientX - left) / width)) * duration)
  }

  const grab = (event: PointerEvent) => {
    if (!duration || event.button !== 0) return
    grabbedAt.current = time
    event.currentTarget.setPointerCapture(event.pointerId)
    seekTo(event)
  }

  const drag = (event: PointerEvent) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) seekTo(event)
  }

  // The finger was scrolling the page.
  const release = () => {
    if (duration) onSeek(grabbedAt.current)
  }

  return (
    <div className={duration ? 'waveform' : 'waveform idle'} onPointerDown={grab} onPointerMove={drag} onPointerCancel={release}>
      <svg viewBox={`0 0 ${peaks.length} 1`} preserveAspectRatio="none" aria-hidden="true">
        {peaks.map((peak, i) => {
          const height = Math.max(LOWEST_BAR, peak)
          return <rect key={i} className={classOf(i)} x={i + 0.2} y={(1 - height) / 2} width={0.6} height={height} />
        })}
      </svg>
      {/* For the keyboard and screen readers: on iOS, a range does not jump to where it is tapped. */}
      <input
        type="range"
        min={0}
        max={duration || 1}
        step={0.1}
        value={time}
        disabled={!duration}
        aria-label={texts.narrationPosition}
        aria-valuetext={clock(time)}
        onChange={(event) => onSeek(Number(event.target.value))}
      />
    </div>
  )
}
