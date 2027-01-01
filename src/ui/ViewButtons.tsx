import type { Play } from '../game/play'
import { texts } from '../i18n/texts'
import { canChase } from './canChase'
import { ToolButton } from './ToolButton'

interface Props {
  play: Play
  chasing: boolean
  onPause: () => void
}

export const ViewButtons = ({ play, chasing, onPause }: Props) => (
  <div className="tools">
    {canChase && <ToolButton icon="thirdPerson" label={texts.thirdPerson} on={chasing} onUse={() => play.toggleChase()} />}
    <ToolButton icon="rotateLeft" label={texts.rotateLeft} onUse={() => play.rotate(-1)} />
    <ToolButton icon="rotateRight" label={texts.rotateRight} onUse={() => play.rotate(1)} />
    <ToolButton icon="pause" label={texts.paused} onUse={onPause} />
  </div>
)
