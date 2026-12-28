import { useEffect, useState } from 'react'
import { faceOf } from '../game/faces'
import type { Faction, GuardKind, MissionJson, SpecialistKind } from '../shared/mission/schema'

interface Props {
  kind: SpecialistKind | GuardKind
  era?: MissionJson['era']
  // Of a uniform of 2350.
  faction?: Faction
  suited?: boolean
}

export const Face = ({ kind, era = 'cold-war', faction, suited }: Props) => {
  const [picture, setPicture] = useState<string>()
  useEffect(() => {
    let wanted = true
    void faceOf(kind, era, faction, suited).then((face) => wanted && setPicture(face))
    return () => {
      wanted = false
    }
  }, [kind, era, faction, suited])
  return <span className="face">{picture && <img src={picture} alt="" draggable={false} />}</span>
}
