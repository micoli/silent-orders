import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import { ToolButton } from './ToolButton'

interface Props extends Pick<PlayState, 'conesShown' | 'sightShown'> {
  play: Play
}

export const OverlayButtons = ({ play, conesShown, sightShown }: Props) => (
  <div className="tools">
    <ToolButton icon="cones" label={texts.cones} on={conesShown} onUse={() => play.toggleCones()} />
    <ToolButton icon="sight" label={texts.showSight} on={sightShown} onUse={() => play.toggleSight()} />
  </div>
)
