import { useEffect, useState } from 'react'
import { faceOf } from '../game/faces'
import type { GuardKind, MissionJson, SpecialistKind } from '../shared/mission/schema'

interface Props {
  kind: SpecialistKind | GuardKind
  era?: MissionJson['era']
}

export const Face = ({ kind, era = 'cold-war' }: Props) => {
  const [picture, setPicture] = useState<string>()
  useEffect(() => {
    let wanted = true
    void faceOf(kind, era).then((face) => wanted && setPicture(face))
    return () => {
      wanted = false
    }
  }, [kind, era])
  return <span className="face">{picture && <img src={picture} alt="" draggable={false} />}</span>
}
