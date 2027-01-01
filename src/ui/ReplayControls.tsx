import type { Play } from '../game/play'
import { texts } from '../i18n/texts'
import { ReplayProgress } from './ReplayProgress'
import { ToolButton } from './ToolButton'

const PACES = [1, 2, 4]

interface Props {
  play: Play
  paused: boolean
  pace: number
  progress: number
  onQuit: () => void
}

export const ReplayControls = ({ play, paused, pace, progress, onQuit }: Props) => (
  <div className="hud-corner">
    <div className="playback">
      <fieldset className="tools paces" aria-label={texts.pace}>
        <ToolButton
          icon={paused ? 'play' : 'pause'}
          label={paused ? texts.resume : texts.paused}
          onUse={() => (paused ? play.resume() : play.pause())}
        />
        {PACES.map((each) => (
          <button
            key={each}
            type="button"
            className={`tool ${each === pace ? 'on' : ''}`}
            aria-pressed={each === pace}
            onClick={() => play.setPace(each)}
          >
            ×{each}
          </button>
        ))}
      </fieldset>
      <ReplayProgress progress={progress} onSeek={(to) => play.seek(to)} />
    </div>
    <div className="tools">
      <ToolButton icon="rotateLeft" label={texts.rotateLeft} onUse={() => play.rotate(-1)} />
      <ToolButton icon="rotateRight" label={texts.rotateRight} onUse={() => play.rotate(1)} />
      <ToolButton icon="back" label={texts.back} onUse={onQuit} />
    </div>
  </div>
)
