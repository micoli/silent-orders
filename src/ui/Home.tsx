import { useState } from 'react'
import { texts } from '../i18n/texts'
import { arrivalOf, invitedTo, knownName } from '../net/identity'
import type { Arrival } from '../net/protocol'
import { MissionList } from './MissionList'
import { TogetherForm } from './TogetherForm'

interface Props {
  onAlone: (mission: string) => void
  onHost: (arrival: Arrival) => void
  onJoin: (code: string, arrival: Arrival) => void
}

export const Home = ({ onAlone, onHost, onJoin }: Props) => {
  const [together, setTogether] = useState(invitedTo() !== '')
  return (
    <div className="home">
      <h1>Silent Orders</h1>
      <p>{texts.tagline}</p>
      <div className="tabs">
        <button className={together ? '' : 'on'} onClick={() => setTogether(false)}>
          {texts.alone}
        </button>
        <button className={together ? 'on' : ''} onClick={() => setTogether(true)}>
          {texts.together}
        </button>
      </div>
      {together ? (
        <TogetherForm
          name={knownName()}
          code={invitedTo()}
          onHost={(name) => onHost(arrivalOf(name))}
          onJoin={(code, name) => onJoin(code, arrivalOf(name))}
        />
      ) : (
        <MissionList onChoose={onAlone} />
      )}
    </div>
  )
}
