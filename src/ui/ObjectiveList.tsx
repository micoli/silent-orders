import { language, texts } from '../i18n/texts'
import type { ObjectiveJson } from '../shared/mission/schema'

export const ObjectiveList = ({ goals }: { goals: (ObjectiveJson & { laid?: boolean })[] }) => (
  <ul className="objectives" aria-label={texts.objectives}>
    {goals
      .filter(({ hidden }) => !hidden)
      .map(({ name, optional, laid }) => (
        <li key={name.fr}>
          {name[language]} {optional && <small>({texts.optional})</small>}
          {laid && <small> ({texts.chargeLaid})</small>}
        </li>
      ))}
    <li>{texts.objective}</li>
  </ul>
)
