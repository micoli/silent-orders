import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'

interface Props extends Pick<PlayState, 'conesShown' | 'sightShown'> {
  play: Play
}

export const OverlayButtons = ({ play, conesShown, sightShown }: Props) => (
  <div className="view-buttons">
    <button className={conesShown ? 'on' : ''} aria-pressed={conesShown} aria-label={texts.cones} onClick={() => play.toggleCones()}>
      🔦
    </button>
    <button className={sightShown ? 'on' : ''} aria-pressed={sightShown} aria-label={texts.showSight} onClick={() => play.toggleSight()}>
      👁
    </button>
  </div>
)
