import { useEffect, useState } from 'react'
import { texts } from '../i18n/texts'
import { arrivalOf, invitedTo, knownName } from '../net/identity'
import type { Arrival } from '../net/protocol'
import { playTitleAmbience } from '../sound/titleAmbience'
import { BackButton } from './BackButton'
import { Backdrop } from './Backdrop'
import { InstallHelp } from './InstallHelp'
import { NewReleaseBanner } from './NewReleaseBanner'
import { Operations } from './Operations'
import { ProgressPanel } from './ProgressPanel'
import { ReleaseNotesPanel } from './ReleaseNotesPanel'
import { Title } from './Title'
import { TogetherForm } from './TogetherForm'
import { useInstall } from './useInstall'
import type { NewRelease } from './useNewRelease'
import type { ReleaseNotes } from './useReleaseNotes'

interface Props {
  onAlone: (mission: string) => void
  onShow: (mission: string) => void
  onHost: (arrival: Arrival) => void
  onJoin: (code: string, arrival: Arrival) => void
  newRelease: NewRelease | null
  releaseNotes: ReleaseNotes
}

export const Home = ({ onAlone, onShow, onHost, onJoin, newRelease, releaseNotes }: Props) => {
  const [screen, setScreen] = useState<'title' | 'operations' | 'together'>(invitedTo() ? 'together' : 'title')
  const [asked, setAsked] = useState(false)
  const [carrying, setCarrying] = useState(false)
  const install = useInstall()
  const reading = screen === 'title' && (asked || releaseNotes.unseen)
  const covered = reading || carrying || install.helping
  const read = () => {
    if (releaseNotes.notes?.length === 0) releaseNotes.onRetry()
    setAsked(true)
  }
  const closeNotes = () => {
    releaseNotes.onSeen()
    setAsked(false)
  }
  const back = () => setScreen('title')
  useEffect(playTitleAmbience, [])
  return (
    <>
      <Backdrop dimmed={screen !== 'title' || covered} />
      {screen === 'title' && !covered && newRelease && <NewReleaseBanner {...newRelease} />}
      {reading && <ReleaseNotesPanel notes={releaseNotes.notes} onClose={closeNotes} />}
      {carrying && <ProgressPanel onClose={() => setCarrying(false)} />}
      {install.helping && <InstallHelp onClose={install.onCloseHelp} />}
      {screen === 'title' && !covered && (
        <Title
          onPlay={onAlone}
          onOperations={() => setScreen('operations')}
          onTogether={() => setScreen('together')}
          onNews={read}
          onProgress={() => setCarrying(true)}
          onInstall={install.onInstall}
        />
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
            onHost={async (name) => onHost(await arrivalOf(name))}
            onJoin={async (code, name) => onJoin(code, await arrivalOf(name))}
          />
        </div>
      )}
    </>
  )
}
