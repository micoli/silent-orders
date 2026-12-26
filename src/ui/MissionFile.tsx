import { language, texts } from '../i18n/texts'
import { numberInEra } from '../shared/mission/missions'
import type { MissionJson } from '../shared/mission/schema'
import { ContextDocument } from './ContextDocument'
import { ObjectiveList } from './ObjectiveList'
import { Panel } from './Panel'
import { ReconMap } from './ReconMap'
import { TextSizeButtons } from './TextSizeButtons'

interface Props {
  mission: MissionJson
  onClose: () => void
}

// What the file said before leaving, to be read again during the mission.
export const MissionFile = ({ mission, onClose }: Props) => {
  const { name, briefing, context, objectives } = mission
  return (
    <Panel kind="file" reference={texts.orderNumber(numberInEra(mission))} title={name[language]} button={texts.back} onButton={onClose}>
      <figure>
        <ReconMap mission={mission} marked />
      </figure>
      <TextSizeButtons />
      {briefing && <p className="briefing">{briefing[language]}</p>}
      <ObjectiveList goals={objectives} />
      {context && <ContextDocument text={context[language]} />}
    </Panel>
  )
}
