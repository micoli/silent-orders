import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import { ActionButton } from './ActionButton'
import { Icon } from './Icon'
import { ABILITY_KEYS, CRAWL_KEY } from './keys'

export const ActionBar = ({ play, state }: { play: Play; state: PlayState }) => {
  const { condition, crawling, carrying, planned, mine } = state.team[state.selected]!
  if (state.confirming) {
    return (
      <div className="actions confirm">
        <button onClick={() => play.cancel()}>
          <Icon name="cancel" /> {texts.cancel}
        </button>
        <button className="go" onClick={() => play.confirm()}>
          <Icon name="confirm" /> {texts.confirm[state.armed!]}
        </button>
      </div>
    )
  }
  const unable = condition !== 'up' || !mine
  if (carrying) {
    return (
      <div className="actions">
        <ActionButton icon="drop" label={texts.drop} shortcut={ABILITY_KEYS.carry} on disabled={unable} onUse={() => play.dropBody()} />
      </div>
    )
  }
  return (
    <div className="actions">
      {state.planning && planned && (
        <ActionButton icon="forget" label={texts.forget} on={false} disabled={false} onUse={() => play.forget()} />
      )}
      <ActionButton
        icon="crawl"
        label={texts.crawl}
        shortcut={CRAWL_KEY}
        on={crawling}
        disabled={unable}
        onUse={() => play.toggleCrawl()}
      />
      {state.abilities.map(({ ability, able, left }) => (
        <ActionButton
          key={ability}
          icon={ability}
          label={texts.abilities[ability]}
          left={left}
          shortcut={ABILITY_KEYS[ability]}
          on={state.armed === ability}
          disabled={unable || !able}
          onUse={() => play.use(ability)}
        />
      ))}
    </div>
  )
}
