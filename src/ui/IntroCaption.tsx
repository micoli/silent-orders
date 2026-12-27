import type { ShotSubject } from '../game/intro'
import { language, texts } from '../i18n/texts'
import { withoutIntonation } from '../shared/mission/intonation'
import { numberInEra } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'
import { Face } from './Face'
import { TypedText } from './TypedText'
import { useSpecialistNames } from './useSpecialistNames'

export const IntroCaption = ({ subject, json }: { subject: ShotSubject; json: MissionJson }) => {
  const names = useSpecialistNames()
  if (subject.kind === 'opening')
    return (
      <>
        <p className="reference">
          {texts.orderNumber(numberInEra(json))} · {texts.eras[json.era]} · {texts.lights[json.light]}
        </p>
        <h2>{json.name[language]}</h2>
        {json.briefing && <TypedText text={withoutIntonation(json.briefing[language])} />}
      </>
    )
  if (subject.kind === 'team')
    return (
      <>
        <p className="reference">{texts.teamTitle}</p>
        <ul className="intro-team">
          {json.team.map(({ specialist }) => (
            <li key={specialist}>
              <Face kind={specialist} era={json.era} />
              {names[specialist]}
            </li>
          ))}
        </ul>
      </>
    )
  if (subject.kind === 'extraction')
    return (
      <>
        <p className="reference">{texts.extraction}</p>
        <h3>{texts.objective}</h3>
      </>
    )
  const { name, optional } = json.objectives[subject.index]!
  return (
    <>
      <p className="reference">
        {texts.goal} {optional && `(${texts.optional})`}
      </p>
      <h3>{name[language]}</h3>
    </>
  )
}
