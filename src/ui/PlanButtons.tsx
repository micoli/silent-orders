import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import { ToolButton } from './ToolButton'

export const PlanButtons = ({ play, state }: { play: Play; state: PlayState }) => (
  <div className="tools">
    <ToolButton icon="plan" label={texts.plan} on={state.planning} onUse={() => play.togglePlanning()} />
    {state.team.some(({ planned }) => planned) && <ToolButton icon="launch" label={texts.launch} on onUse={() => play.launch()} />}
  </div>
)
