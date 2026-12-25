import type { Play } from '../game/play'
import { texts } from '../i18n/texts'
import { ToolButton } from './ToolButton'

export const ViewButtons = ({ play, onPause }: { play: Play; onPause: () => void }) => (
  <div className="tools">
    <ToolButton icon="rotateLeft" label={texts.rotateLeft} onUse={() => play.rotate(-1)} />
    <ToolButton icon="rotateRight" label={texts.rotateRight} onUse={() => play.rotate(1)} />
    <ToolButton icon="pause" label={texts.paused} onUse={onPause} />
  </div>
)
