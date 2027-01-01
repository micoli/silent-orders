import type { Play, PlayState } from '../game/play'
import { abilityName, texts } from '../i18n/texts'
import type { Ability } from '../shared/world/commands'
import { ActionButton } from './ActionButton'
import { ActionStack } from './ActionStack'
import { abilityIcon } from './iconPaths'
import { ABILITY_KEYS, CRAWL_KEY, WAIT_KEY } from './keys'

const postureLabel = (crawling: boolean, wet: boolean, adrift: boolean): string => {
  if (adrift) return crawling ? texts.era2350.thrustersOn : texts.era2350.thrustersOff
  if (wet) return crawling ? texts.surface : texts.dive
  return texts.crawl
}

export const ActionBar = ({ play, state }: { play: Play; state: PlayState }) => {
  const { condition, crawling, wet, adrift, mine } = state.team[state.selected]!
  const unable = condition !== 'up' || !mine
  if (state.laden) {
    return (
      <div className="actions">
        <ActionButton icon="drop" label={texts.drop} shortcut={ABILITY_KEYS.carry} on disabled={unable} onUse={() => play.dropBody()} />
      </div>
    )
  }
  return (
    <div className="actions">
      <ActionButton
        icon="crawl"
        label={postureLabel(crawling, wet, adrift)}
        shortcut={CRAWL_KEY}
        on={crawling}
        disabled={unable}
        onUse={() => play.toggleCrawl()}
      />
      {state.escorting && (
        <ActionButton icon="wait" label={texts.wait} shortcut={WAIT_KEY} on={false} disabled={unable} onUse={() => play.holdWards()} />
      )}
      {state.abilities
        .filter(({ ability }) => ability !== 'bind')
        .map(({ ability, able, left }) => {
          const button = (each: Ability, onHold?: () => void) => (
            <ActionButton
              key={each}
              icon={abilityIcon(each, play.mission.era)}
              label={abilityName(each, play.mission.era)}
              left={left}
              shortcut={ABILITY_KEYS[each]}
              on={state.armed === each}
              disabled={unable || !able}
              onUse={() => play.use(each)}
              onHold={onHold}
            />
          )
          if (ability !== 'tie' || !state.abilities.some((each) => each.ability === 'bind')) return button(ability)
          return (
            <ActionStack
              key={ability}
              label={abilityName('bind', play.mission.era)}
              disabled={unable || !able}
              pinned={state.armed === 'bind'}
              extra={button('bind')}
            >
              {(reveal) => button(ability, reveal)}
            </ActionStack>
          )
        })}
    </div>
  )
}
