import { language, texts } from '../i18n/texts'
import type { ObjectiveJson } from '../shared/mission/schema'
import type { SaveEntry } from '../shared/world/saveTree'

// Worked out here so that everyone reads it in their own language.
export const saveName = ({ name, played, reached, done }: SaveEntry, goals: ObjectiveJson[]): string => {
  if (name) return name
  const seconds = Math.floor(played)
  const time = [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':')
  const goal = reached === null ? undefined : goals[reached]
  return `${time} · ${goal ? goal.name[language] : texts.objectivesDone(done, goals.filter(({ kind }) => kind !== 'quiet').length)}`
}
