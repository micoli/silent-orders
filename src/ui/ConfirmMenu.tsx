import type { Play } from '../game/play'
import { texts } from '../i18n/texts'
import type { Ability } from '../shared/world/commands'
import { RadialMenu } from './RadialMenu'

export const ConfirmMenu = ({ play, ability }: { play: Play; ability: Ability }) => (
  <RadialMenu
    anchor={play.targetOnScreen}
    slide={play.slide}
    choices={[
      { icon: ability, label: texts.confirm[ability]!, tone: 'grave', onUse: () => play.confirm() },
      { icon: 'cancel', label: texts.cancel, onUse: () => play.cancel() },
    ]}
  />
)
