import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'

export const PlanButtons = ({ play, state }: { play: Play; state: PlayState }) => (
  <div className="view-buttons">
    <button
      className={state.planning ? 'on' : ''}
      aria-pressed={state.planning}
      aria-label={texts.plan}
      onClick={() => play.togglePlanning()}
    >
      📋
    </button>
    {state.team.some(({ planned }) => planned) && (
      <button className="go" aria-label={texts.launch} onClick={() => play.launch()}>
        ▶▶
      </button>
    )}
  </div>
)
