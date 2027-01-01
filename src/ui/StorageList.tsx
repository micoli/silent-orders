import type { MissionUsage, StoredKind } from '../game/storageUsage'
import { language, texts } from '../i18n/texts'
import { missionById } from '../shared/mission/missions'
import { StoredLine } from './StoredLine'

interface Props {
  usages: MissionUsage[]
  onRemove: (mission: string, kind: StoredKind) => void
}

const nameOf = (mission: string): string => missionById(mission)?.name[language] ?? mission

export const StorageList = ({ usages, onRemove }: Props) => {
  if (!usages.length) return <p className="hint">{texts.storageEmpty}</p>
  const named = usages.map((usage) => ({ ...usage, name: nameOf(usage.mission) })).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <>
      <h3>{texts.storageTitle}</h3>
      <ul className="stored">
        {named.map(({ mission, name, saves, replays }) => (
          <li key={mission}>
            <strong>{name}</strong>
            <StoredLine label={texts.savesVolume} bytes={saves} mission={name} onRemove={() => onRemove(mission, 'saves')} />
            <StoredLine label={texts.replaysVolume} bytes={replays} mission={name} onRemove={() => onRemove(mission, 'replays')} />
          </li>
        ))}
      </ul>
    </>
  )
}
