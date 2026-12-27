import { language, texts } from '../i18n/texts'
import { articleFor } from '../shared/mission/reference'
import type { ReferenceJson } from '../shared/mission/schema'

export const HistoricalReferences = ({ references }: { references: ReferenceJson[] }) => (
  <>
    <h3>{texts.references}</h3>
    <ul className="historical-references">
      {references.map(({ article, note }) => {
        const { title, url, language: written } = articleFor(article, language)
        return (
          <li key={url}>
            <a href={url} target="_blank" rel="noreferrer" hrefLang={written}>
              {title}
            </a>
            {written !== language && ` ${texts.inOtherLanguage}`} — {note[language]}
          </li>
        )
      })}
    </ul>
  </>
)
