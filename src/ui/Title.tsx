import { chosenExtra } from '../game/extraChoice'
import { lastPlayed } from '../game/lastPlayed'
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
  const saved = (json: (typeof MISSIONS)[number]) => readTree(gameOf(json.id, chosenExtra(json))).current !== null
  const last = MISSIONS.find(({ id }) => id === lastPlayed())
  // Without a last mission, as on a device that played before it was kept, any saved one will do.
  const kept = last ? (saved(last) || !medalsWon(last.id) ? last : undefined) : MISSIONS.findLast(saved)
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
