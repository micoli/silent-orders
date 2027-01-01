import type { Play, PlayState } from '../game/play'
import { abilityName, texts } from '../i18n/texts'
import type { Ability } from '../shared/world/commands'
import { ActionButton } from './ActionButton'
import { ActionStack } from './ActionStack'
import { abilityIcon } from './iconPaths'
import { ABILITY_KEYS, CRAWL_KEY, WAIT_KEY } from './keys'

// The first one is the button, the others are behind it.
const TYING: Ability[] = ['tie', 'bind', 'haul']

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
        .filter(({ ability }) => ability === 'tie' || !TYING.includes(ability))
        .map((offered) => {
          const button = ({ ability, able, left }: typeof offered, onUse = () => play.use(ability), onHold?: () => void) => (
            <ActionButton
              key={ability}
              icon={abilityIcon(ability, play.mission.era)}
              label={abilityName(ability, play.mission.era)}
              left={left}
              shortcut={ABILITY_KEYS[ability]}
              on={state.armed === ability}
              disabled={unable || !able}
              onUse={onUse}
              onHold={onHold}
            />
          )
          const ways = TYING.flatMap((way) => state.abilities.filter((each) => each.ability === way))
          if (offered.ability !== 'tie' || ways.length < 2) return button(offered)
          // The way in use, or else the one last chosen, takes the place of the button.
          const shown = ways.find((way) => way.ability === state.armed) ?? ways.find((way) => way.ability === state.tying) ?? offered
          return (
            <ActionStack
              key="tying"
              label={ways
                .slice(1)
                .map((way) => abilityName(way.ability, play.mission.era))
                .join(', ')}
              disabled={unable || !shown.able}
              extra={ways.filter((way) => way !== shown).map((way) => button(way, () => play.chooseTying(way.ability)))}
            >
              {(toggle) => button(shown, undefined, toggle)}
            </ActionStack>
          )
        })}
    </div>
  )
}
