import type { Play } from '../game/play'
import { texts } from '../i18n/texts'

export const ViewButtons = ({ play }: { play: Play }) => (
  <div className="view-buttons">
    <button aria-label={texts.rotateLeft} onClick={() => play.rotate(-1)}>
      ↺
    </button>
    <button aria-label={texts.rotateRight} onClick={() => play.rotate(1)}>
      ↻
    </button>
    <button aria-label={texts.paused} onClick={() => play.pause()}>
      ⏸
    </button>
  </div>
)
