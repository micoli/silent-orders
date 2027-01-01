import { useEffect, useState } from 'react'
import { texts } from '../i18n/texts'
import type { Click } from '../playtest/player'
import type { MissionJson } from '../shared/mission/schema'
import { Panel } from './Panel'
import { SolveGame } from './SolveGame'

const SOLUTIONS = import.meta.glob<Click[]>(['../playtest/solutions/*.json', '../playtest/variants/solutions/*.json'], {
  import: 'default',
})

interface Props {
  json: MissionJson
  onQuit: () => void
}

const SolutionScreen = ({ json, onQuit }: Props) => {
  const [clicks, setClicks] = useState<Click[] | null>(null)
  const load = Object.entries(SOLUTIONS).find(([path]) => path.endsWith(`/${json.id}.json`))?.[1]
  useEffect(() => void load?.().then(setClicks), [load])
  if (!load) return <Panel title={texts.noSolution} button={texts.back} onButton={onQuit} />
  return clicks && <SolveGame json={json} clicks={clicks} onQuit={onQuit} />
}

export default SolutionScreen
