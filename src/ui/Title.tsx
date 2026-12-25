import { medalsWon } from '../game/medalBox'
import { readSave } from '../game/saves'
import { language, texts } from '../i18n/texts'
import { MISSIONS } from '../shared/mission/missions'
import { MainMenu } from './MainMenu'

interface Props {
  onPlay: (mission: string) => void
  onOperations: () => void
  onTogether: () => void
}

export const Title = ({ onPlay, onOperations, onTogether }: Props) => {
  const kept = MISSIONS.findLast(({ id }) => readSave(id, 'auto'))
  const next = kept ?? MISSIONS.find(({ id }) => !medalsWon(id)) ?? MISSIONS[0]!
  return (
    <div className="title">
      <h1>
        <span>Silent</span>
        <span>Orders</span>
      </h1>
      <MainMenu
        entries={[
          { label: kept ? texts.resumeGame : texts.newGame, detail: next.name[language], onUse: () => onPlay(next.id) },
          { label: texts.operations, onUse: onOperations },
          { label: texts.together, onUse: onTogether },
        ]}
      />
    </div>
  )
}
