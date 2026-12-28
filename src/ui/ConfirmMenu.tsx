import type { Play } from '../game/play'
import { confirmName, texts } from '../i18n/texts'
import type { Ability } from '../shared/world/commands'
import { abilityIcon } from './iconPaths'
import { RadialMenu } from './RadialMenu'

export const ConfirmMenu = ({ play, ability }: { play: Play; ability: Ability }) => (
  <RadialMenu
    anchor={play.targetOnScreen}
    slide={play.slide}
    choices={[
      {
        icon: abilityIcon(ability, play.mission.era),
        label: confirmName(ability, play.mission.era)!,
        tone: 'grave',
        onUse: () => play.confirm(),
      },
      { icon: 'cancel', label: texts.cancel, onUse: () => play.cancel() },
    ]}
  />
)
