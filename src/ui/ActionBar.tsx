import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import { ActionButton } from './ActionButton'
import { ABILITY_ICONS } from './icons'

export const ActionBar = ({ play, state }: { play: Play; state: PlayState }) => {
  const { condition, crawling, carrying, planned, mine } = state.team[state.selected]!
  if (state.confirming) {
    return (
      <div className="actions confirm">
        <button onClick={() => play.cancel()}>✕ {texts.cancel}</button>
        <button className="go" onClick={() => play.confirm()}>
          ✓ {texts.confirm[state.armed!]}
        </button>
      </div>
    )
  }
  const unable = condition !== 'up' || !mine
  if (carrying) {
    return (
      <div className="actions">
        <ActionButton icon={ABILITY_ICONS.carry} label={texts.drop} on disabled={unable} onUse={() => play.dropBody()} />
      </div>
    )
  }
  return (
    <div className="actions">
      {state.planning && planned && <ActionButton icon="⌫" label={texts.forget} on={false} disabled={false} onUse={() => play.forget()} />}
      <ActionButton icon="🐍" label={texts.crawl} on={crawling} disabled={unable} onUse={() => play.toggleCrawl()} />
      {state.abilities.map(({ ability, able, left }) => (
        <ActionButton
          key={ability}
          icon={ABILITY_ICONS[ability]}
          label={left === null ? texts.abilities[ability] : `${texts.abilities[ability]} ${left}`}
          on={state.armed === ability}
          disabled={unable || !able}
          onUse={() => play.use(ability)}
        />
      ))}
    </div>
  )
}
