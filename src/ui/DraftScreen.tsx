import { useMemo } from 'react'
import { type MissionJson, missionSchema } from '../shared/mission/schema'
import { SoloGame } from './SoloGame'

const DRAFTS = import.meta.glob<MissionJson>('../shared/mission/drafts/*.json', { eager: true, import: 'default' })

const DraftScreen = ({ id }: { id: string }) => {
  const json = useMemo(() => {
    const draft = DRAFTS[`../shared/mission/drafts/${id}.json`]
    return draft && missionSchema.parse(draft)
  }, [id])
  const onQuit = () => location.assign(location.pathname)
  if (!json) return <p>No draft named {id}.</p>
  return <SoloGame json={json} onQuit={onQuit} />
}

export default DraftScreen
