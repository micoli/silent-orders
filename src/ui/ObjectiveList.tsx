import { language, texts } from '../i18n/texts'
import type { ObjectiveJson } from '../shared/mission/schema'

export const ObjectiveList = ({ goals }: { goals: ObjectiveJson[] }) => (
  <ul className="objectives" aria-label={texts.objectives}>
    {goals
      .filter(({ hidden }) => !hidden)
      .map(({ name, optional }) => (
        <li key={name.fr}>
          {name[language]} {optional && <small>({texts.optional})</small>}
        </li>
      ))}
    <li>{texts.objective}</li>
  </ul>
)
