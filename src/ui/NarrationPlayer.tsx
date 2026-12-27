import { texts } from '../i18n/texts'
import { ToolButton } from './ToolButton'
import { useNarration } from './useNarration'

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export const NarrationPlayer = ({ file }: { file: string }) => {
  const { playing, failed, muted, time, duration, toggle, seek } = useNarration(file)
  const label = muted ? texts.narrationMuted : playing ? texts.pauseNarration : texts.listen
  return (
    <div className="narration" role="group" aria-label={texts.narration}>
      <ToolButton icon={muted ? 'muted' : playing ? 'pause' : 'play'} label={label} disabled={muted} onUse={toggle} />
      <input
        type="range"
        min={0}
        max={duration || 1}
        step={0.1}
        value={time}
        disabled={!duration}
        aria-label={texts.narrationPosition}
        aria-valuetext={clock(time)}
        onChange={(event) => seek(Number(event.target.value))}
      />
      <span role="status">{failed ? texts.narrationFailed : duration ? `${clock(time)} / ${clock(duration)}` : ''}</span>
    </div>
  )
}
