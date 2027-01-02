import { ERAS } from '../shared/mission/schema'
import type { MissionEntry } from './api'
import { TreeBranch } from './TreeBranch'

interface Props {
  missions: MissionEntry[]
  current: string
  onOpen: (id: string) => void
}

export const MissionTree = ({ missions, current, onOpen }: Props) => (
  <ul className="tree">
    {ERAS.map((era) => {
      const ofEra = missions.filter((mission) => mission.era === era)
      if (!ofEra.length) return null
      return (
        <TreeBranch key={era} id={`maps.${era}`} label={`${era} (${ofEra.length})`} initiallyOpen={ofEra.some(({ id }) => id === current)}>
          {ofEra.map(({ id }) => (
            <li key={id}>
              <button className={id === current ? 'on' : ''} onClick={() => onOpen(id)}>
                {id}
              </button>
            </li>
          ))}
        </TreeBranch>
      )
    })}
  </ul>
)
