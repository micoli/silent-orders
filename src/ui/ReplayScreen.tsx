import { useEffect, useState } from 'react'
import { decodeReplay, type Replay } from '../game/replay'
import { texts } from '../i18n/texts'
import { Panel } from './Panel'
import { ReplayView } from './ReplayView'

interface Props {
  data: string
  onPlay: (mission: string) => void
  onQuit: () => void
}

export const ReplayScreen = ({ data, onPlay, onQuit }: Props) => {
  // Undefined while it is being read, null when it cannot be.
  const [replay, setReplay] = useState<Replay | null>()
  useEffect(() => {
    void decodeReplay(data).then(setReplay)
  }, [data])
  if (replay === undefined) return null
  if (replay === null) return <Panel title={texts.replayBroken} button={texts.back} onButton={onQuit} />
  return <ReplayView replay={replay} onPlay={() => onPlay(replay.mission)} onQuit={onQuit} />
}
