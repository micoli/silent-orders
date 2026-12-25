import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import type { Ability } from '../shared/world/specialist'
import { ActionButton } from './ActionButton'

const ICONS: Record<Ability, string> = { knife: '🗡️', stun: '✊', carry: '🧍', revive: '🩹' }

export const ActionBar = ({ play, state }: { play: Play; state: PlayState }) => {
  const { condition, crawling, carrying } = state.team[state.selected]!
  if (state.confirming) {
    return (
      <div className="actions confirm">
        <button onClick={() => play.cancel()}>✕ {texts.cancel}</button>
        <button className="go" onClick={() => play.confirm()}>
          ✓ {texts.confirm}
        </button>
      </div>
    )
  }
  const unable = condition !== 'up'
  return (
    <div className="actions">
      <ActionButton icon="🐍" label={texts.crawl} on={crawling} disabled={unable || carrying} onUse={() => play.toggleCrawl()} />
      {state.abilities.map((ability) => (
        <ActionButton
          key={ability}
          icon={ICONS[ability]}
          label={ability === 'carry' && carrying ? texts.drop : texts.abilities[ability]}
          on={state.armed === ability}
          disabled={unable || (carrying && ability !== 'carry')}
          onUse={() => play.use(ability)}
        />
      ))}
    </div>
  )
}
