import { texts } from '../i18n/texts'
import { clock } from './clock'
import { ToolButton } from './ToolButton'
import { useNarration } from './useNarration'
import { useWaveform } from './useWaveform'
import { Waveform } from './Waveform'

export const NarrationPlayer = ({ file }: { file: string }) => {
  const { playing, failed, muted, time, duration, toggle, seek } = useNarration(file)
  const peaks = useWaveform(file, duration > 0)
  const label = muted ? texts.narrationMuted : playing ? texts.pauseNarration : texts.listen
  return (
    <div className="narration" role="group" aria-label={texts.narration}>
      <ToolButton icon={muted ? 'muted' : playing ? 'pause' : 'play'} label={label} disabled={muted} onUse={toggle} />
      <Waveform peaks={peaks} playing={playing} time={time} duration={duration} onSeek={seek} />
      <span role="status">{failed ? texts.narrationFailed : duration ? `${clock(time)} / ${clock(duration)}` : ''}</span>
    </div>
  )
}
