import { useEffect } from 'react'
import { medalsWon } from '../game/medalBox'
import { texts } from '../i18n/texts'
import { arrivalOf, invitedTo, knownName } from '../net/identity'
import type { Arrival } from '../net/protocol'
import { MISSIONS, missionById } from '../shared/mission/missions'
import { playTitleAmbience } from '../sound/titleAmbience'
import { BackButton } from './BackButton'
import { Backdrop } from './Backdrop'
import { InstallHelp } from './InstallHelp'
import { NewReleaseBanner } from './NewReleaseBanner'
import { close, open, swap } from './navigation'
import { Operations } from './Operations'
import { ProgressPanel } from './ProgressPanel'
import { ReleaseNotesPanel } from './ReleaseNotesPanel'
import type { Route } from './route'
import { Title } from './Title'
import { TogetherForm } from './TogetherForm'
import { useInstall } from './useInstall'
import type { NewRelease } from './useNewRelease'
import type { ReleaseNotes } from './useReleaseNotes'

const nextEra = () => (MISSIONS.find(({ id }) => !medalsWon(id)) ?? MISSIONS[0]!).era

interface Props {
  route: Route
  onHost: (arrival: Arrival) => void
  onJoin: (code: string, arrival: Arrival) => void
  newRelease: NewRelease | null
  releaseNotes: ReleaseNotes
}

export const Home = ({ route, onHost, onJoin, newRelease, releaseNotes }: Props) => {
  const { screen } = route
  const install = useInstall()
  const atTitle = screen === 'title' || screen === 'news' || screen === 'progress'
  const carrying = screen === 'progress'
  const reading = screen === 'news' || (screen === 'title' && releaseNotes.unseen)
  const covered = reading || carrying || install.helping
  const read = () => {
    if (releaseNotes.notes?.length === 0) releaseNotes.onRetry()
    open({ screen: 'news' })
  }
  const closeNotes = () => {
    releaseNotes.onSeen()
    if (screen === 'news') back()
  }
  const back = () => close({ screen: 'title' })
  const play = (mission: string) => open({ screen: 'play', mission })
  useEffect(playTitleAmbience, [])
  return (
    <>
      <Backdrop dimmed={!atTitle || covered} />
      {atTitle && !covered && newRelease && <NewReleaseBanner {...newRelease} />}
      {reading && <ReleaseNotesPanel notes={releaseNotes.notes} onClose={closeNotes} />}
      {carrying && <ProgressPanel onClose={back} />}
      {install.helping && <InstallHelp onClose={install.onCloseHelp} />}
      {atTitle && !covered && (
        <Title
          onPlay={play}
          onOperations={() => open({ screen: 'operations', era: nextEra() })}
          onTogether={() => open({ screen: 'together' })}
          onNews={read}
          onProgress={() => open({ screen: 'progress' })}
          onInstall={install.onInstall}
        />
      )}
      {route.screen === 'operations' && (
        <Operations
          picked={route.mission}
          era={route.era}
          unfinished={route.unfinished}
          onEra={(era) => swap({ ...route, era })}
          onUnfinished={(unfinished) => swap({ ...route, unfinished })}
          onPick={(mission) => (route.mission ? swap : open)({ ...route, era: missionById(mission)!.era, mission })}
          onPlay={play}
          onShow={(mission) => open({ screen: 'lesson', mission })}
          onUnpick={() => close({ ...route, mission: undefined })}
          onBack={back}
        />
      )}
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
