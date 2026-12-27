import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import { ToolButton } from './ToolButton'

export const PlanButtons = ({ play, state }: { play: Play; state: PlayState }) => (
  <div className="tools">
    <ToolButton icon="plan" label={texts.plan} on={state.planning} onUse={() => play.togglePlanning()} />
  </div>
)
