import type { ReactNode } from 'react'
import { medalsWon } from '../game/medalBox'
import { language, texts } from '../i18n/texts'
import type { MissionJson } from '../shared/mission/schema'
import { Danger } from './Danger'
import { Face } from './Face'
import { Medals } from './Medals'
import { ObjectiveList } from './ObjectiveList'
import { ReconMap } from './ReconMap'

export const Dossier = ({ mission, children }: { mission: MissionJson; children: ReactNode }) => {
  const { rank, name, era, light, briefing, team, guards, par, objectives } = mission
  const won = medalsWon(mission.id)
  const watch = guards.reduce((sum, { followers }) => sum + 1 + followers, 0)
  return (
    <article className="dossier paper">
      <span className="stamp">{texts.secret}</span>
      <p className="reference">
        {texts.orderNumber(rank)} · {texts.eras[era]}, {texts.lights[light]}
      </p>
      <h2>{name[language]}</h2>
      <figure>
        <ReconMap mission={mission} marked />
      </figure>
      <div className="details">
        {briefing && <p className="briefing">{briefing[language]}</p>}
        <ObjectiveList goals={objectives} />
        <p className="facts">
          <Danger rank={rank} /> {texts.guards(watch)} · {texts.timeToBeat(par)}
        </p>
        <ul className="squad" aria-label={texts.teamTitle}>
          {team.map(({ specialist }) => (
            <li key={specialist}>
              <Face kind={specialist} era={era} />
              {texts.specialists[specialist]}
            </li>
          ))}
        </ul>
        {won && <Medals earned={won} />}
      </div>
      <div className="orders">{children}</div>
    </article>
  )
}
