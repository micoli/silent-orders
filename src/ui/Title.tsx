import { chosenExtra } from '../game/extraChoice'
import { medalsWon } from '../game/medalBox'
import { gameOf, readTree } from '../game/saves'
import { language, texts } from '../i18n/texts'
import { currentRelease, operationOf } from '../releases/release'
import { MISSIONS } from '../shared/mission/missions'
import { MainMenu } from './MainMenu'
import { MuteButton } from './MuteButton'

interface Props {
  onPlay: (mission: string) => void
  onOperations: () => void
  onTogether: () => void
  onNews: () => void
  onProgress: () => void
  // Absent when the game is installed, or cannot be.
  onInstall?: () => void
}

export const Title = ({ onPlay, onOperations, onTogether, onNews, onProgress, onInstall }: Props) => {
  const kept = MISSIONS.findLast((json) => readTree(gameOf(json.id, chosenExtra(json))).current !== null)
  const next = kept ?? MISSIONS.find(({ id }) => !medalsWon(id)) ?? MISSIONS[0]!
  return (
    <div className="title">
      <div className="title-sound">
        <MuteButton />
      </div>
      <h1>
        <span>United</span>
        <span>Freedom</span>
        <span>Shadows</span>
      </h1>
      <MainMenu
        entries={[
          { label: kept ? texts.resumeGame : texts.newGame, detail: next.name[language], onUse: () => onPlay(next.id) },
          { label: texts.operations, onUse: onOperations },
          { label: texts.together, onUse: onTogether },
          { label: texts.news, detail: texts.operation(operationOf(currentRelease())), onUse: onNews },
          { label: texts.progress, onUse: onProgress },
          ...(onInstall ? [{ label: texts.installGame, onUse: onInstall }] : []),
        ]}
      />
    </div>
  )
}
