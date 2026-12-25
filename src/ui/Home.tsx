import { useState } from 'react'
import { texts } from '../i18n/texts'
import { arrivalOf, invitedTo, knownName } from '../net/identity'
import type { Arrival } from '../net/protocol'
import { BackButton } from './BackButton'
import { Backdrop } from './Backdrop'
import { Operations } from './Operations'
import { Title } from './Title'
import { TogetherForm } from './TogetherForm'

interface Props {
  onAlone: (mission: string) => void
  onShow: (mission: string) => void
  onHost: (arrival: Arrival) => void
  onJoin: (code: string, arrival: Arrival) => void
}

export const Home = ({ onAlone, onShow, onHost, onJoin }: Props) => {
  const [screen, setScreen] = useState<'title' | 'operations' | 'together'>(invitedTo() ? 'together' : 'title')
  const back = () => setScreen('title')
  return (
    <>
      <Backdrop dimmed={screen !== 'title'} />
      {screen === 'title' && (
        <Title onPlay={onAlone} onOperations={() => setScreen('operations')} onTogether={() => setScreen('together')} />
      )}
      {screen === 'operations' && <Operations onPlay={onAlone} onShow={onShow} onBack={back} />}
      {screen === 'together' && (
        <div className="screen narrow">
          <header>
            <BackButton onUse={back} />
            <h1>{texts.together}</h1>
          </header>
          <TogetherForm
            name={knownName()}
            code={invitedTo()}
            onHost={(name) => onHost(arrivalOf(name))}
            onJoin={(code, name) => onJoin(code, arrivalOf(name))}
          />
        </div>
      )}
    </>
  )
}
