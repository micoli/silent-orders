import type { ReactNode } from 'react'
import { medalsWon } from '../game/medalBox'
import { language, texts } from '../i18n/texts'
import { rankOf } from '../shared/mission/ranking'
import type { MissionJson, SpecialistKind } from '../shared/mission/schema'
import { Briefing } from './Briefing'
import { ContextDocument } from './ContextDocument'
import { Danger } from './Danger'
import { ExtraPicker } from './ExtraPicker'
import { Medals } from './Medals'
import { ObjectiveList } from './ObjectiveList'
import { orderReference } from './orderReference'
import { ReconMap } from './ReconMap'
import { Squad } from './Squad'
import { TextSizeButtons } from './TextSizeButtons'

interface Props {
  mission: MissionJson
  extra: SpecialistKind | null
  onExtra: (extra: SpecialistKind | null) => void
  children: ReactNode
}

export const Dossier = ({ mission, extra, onExtra, children }: Props) => {
  const { name, era, light, team, guards, vehicles, par, objectives } = mission
  const won = medalsWon(mission.id)
  const watch = guards.reduce((sum, { followers }) => sum + 1 + followers, 0) + vehicles.reduce((sum, { crew }) => sum + crew.length, 0)
  return (
    <article className="dossier paper">
      <span className="stamp">{texts.secret}</span>
      <p className="reference">
        {orderReference(mission)} · {texts.eras[era]}, {texts.lights[light]}
      </p>
      <h2>{name[language]}</h2>
      <figure>
        <ReconMap mission={mission} marked />
      </figure>
      <TextSizeButtons />
      <div className="details">
        <Briefing mission={mission} />
        <ObjectiveList goals={objectives} />
        <p className="facts">
          <Danger rank={rankOf(mission.id)} /> {texts.guards(watch)} · {texts.timeToBeat(par)}
        </p>
        <Squad team={team} era={era} />
        <ExtraPicker mission={mission} chosen={extra} hint={texts.extraHint} onChoose={onExtra} />
        {won && <Medals earned={won} />}
      </div>
      <ContextDocument mission={mission} />
      <div className="orders">{children}</div>
    </article>
  )
}
