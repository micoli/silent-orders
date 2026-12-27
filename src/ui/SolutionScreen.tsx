import { useEffect, useState } from 'react'
import type { Click } from '../playtest/player'
import type { MissionJson } from '../shared/mission/schema'
import { SolveGame } from './SolveGame'

const SOLUTIONS = import.meta.glob<Click[]>('../playtest/solutions/*.json', { import: 'default' })

interface Props {
  json: MissionJson
  onQuit: () => void
}

const SolutionScreen = ({ json, onQuit }: Props) => {
  const [clicks, setClicks] = useState<Click[] | null>(null)
  useEffect(() => {
    void SOLUTIONS[`../playtest/solutions/${json.id}.json`]?.().then(setClicks)
  }, [json.id])
  return clicks && <SolveGame json={json} clicks={clicks} onQuit={onQuit} />
}

export default SolutionScreen
